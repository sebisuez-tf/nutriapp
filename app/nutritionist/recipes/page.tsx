import { requireRole } from '@/lib/actions/auth'
import { getRecipesByNutritionistId } from '@/lib/db/queries/recipes'
import { PageHeader } from '@/components/shared/PageHeader'
import { RecipeCard } from '@/components/nutritionist/RecipeCard'
import { seedRecipesAction } from '@/lib/actions/recipes-seed'
import { Button } from '@/components/ui/button'
import { ChefHat, Search, PlusCircle } from 'lucide-react'
import Link from 'next/link'

// ─── Category config ──────────────────────────────────────────────────────────

const CATEGORIES = [
  { value: 'todas', label: 'Todas' },
  { value: 'desayuno', label: 'Desayuno', activeClass: 'bg-blue-50 text-blue-600 border-blue-200' },
  { value: 'almuerzo', label: 'Almuerzo', activeClass: 'bg-green-50 text-green-600 border-green-200' },
  { value: 'cena', label: 'Cena', activeClass: 'bg-purple-50 text-purple-600 border-purple-200' },
  { value: 'merienda', label: 'Merienda', activeClass: 'bg-yellow-50 text-yellow-600 border-yellow-200' },
  { value: 'colacion', label: 'Colación', activeClass: 'bg-orange-50 text-orange-600 border-orange-200' },
]

// ─── Page ─────────────────────────────────────────────────────────────────────

interface RecipesPageProps {
  searchParams: Promise<{ search?: string; category?: string; tag?: string }>
}

export default async function RecipesPage({ searchParams }: RecipesPageProps) {
  const current = await requireRole(['nutritionist', 'super_admin'])
  const nutritionistId = current.nutritionist?.id

  if (!nutritionistId) {
    return <div>Perfil de nutricionista no encontrado</div>
  }

  const params = await searchParams
  const search = params.search ?? ''
  const category = params.category ?? 'todas'
  const tag = params.tag ?? 'todos'

  const allRecipes = await getRecipesByNutritionistId(nutritionistId)

  // ── Server-side filtering ────────────────────────────────────────────────────
  const filtered = allRecipes.filter((r) => {
    const matchSearch =
      search.trim() === '' ||
      r.title.toLowerCase().includes(search.trim().toLowerCase())

    const matchCategory =
      category === 'todas' ||
      (r.category ?? '').toLowerCase() === category.toLowerCase()

    const matchTag =
      tag === 'todos' || (r.tags ?? []).includes(tag)

    return matchSearch && matchCategory && matchTag
  })

  // ── Collect unique tags for the dropdown ────────────────────────────────────
  const allTags = Array.from(
    new Set(allRecipes.flatMap((r) => r.tags ?? []).filter(Boolean))
  ).sort() as string[]

  // ── Build query helper ───────────────────────────────────────────────────────
  function buildHref(overrides: Record<string, string>) {
    const p: Record<string, string> = {}
    if (search) p.search = search
    if (category && category !== 'todas') p.category = category
    if (tag && tag !== 'todos') p.tag = tag
    Object.assign(p, overrides)
    // Remove defaults
    if (p.category === 'todas') delete p.category
    if (p.tag === 'todos') delete p.tag
    if (!p.search) delete p.search
    const qs = new URLSearchParams(p).toString()
    return `/nutritionist/recipes${qs ? `?${qs}` : ''}`
  }

  // ── Empty: no recipes at all ─────────────────────────────────────────────────
  if (allRecipes.length === 0) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Recetas"
          description="Tu banco de recetas saludables"
          action={
            <Button variant="outline" size="sm" disabled>
              <PlusCircle className="mr-1.5 h-4 w-4" />
              Nueva receta
            </Button>
          }
        />
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-gray-200 bg-[#FAFAFA] p-10 text-center">
          <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-gray-100/80 text-gray-400">
            <ChefHat className="h-6 w-6" />
          </div>
          <h3 className="mb-1 text-base font-semibold text-gray-900">No tenés recetas aún</h3>
          <p className="mb-4 max-w-xs text-sm text-gray-400 leading-relaxed">
            Cargá las recetas de ejemplo para empezar rápido o creá tus propias recetas.
          </p>
          <form action={seedRecipesAction}>
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-lg bg-[#F97316] px-4 py-2 text-sm font-medium text-white shadow-sm transition-colors hover:bg-[#EA580C] focus:outline-none focus:ring-2 focus:ring-[#F97316] focus:ring-offset-2"
            >
              <ChefHat className="h-4 w-4" />
              Cargar recetas de ejemplo
            </button>
          </form>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Recetas"
        description="Tu banco de recetas saludables"
        action={
          <Button variant="outline" size="sm" disabled>
            <PlusCircle className="mr-1.5 h-4 w-4" />
            Nueva receta
          </Button>
        }
      />

      {/* ── Filters ─────────────────────────────────────────────────────────── */}
      <div className="flex flex-col gap-3">
        {/* Search */}
        <form method="GET" className="flex gap-2">
          {category !== 'todas' && <input type="hidden" name="category" value={category} />}
          {tag !== 'todos' && <input type="hidden" name="tag" value={tag} />}
          <div className="relative max-w-sm flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400 pointer-events-none" />
            <input
              type="text"
              name="search"
              defaultValue={search}
              placeholder="Buscar receta..."
              className="w-full rounded-lg border border-gray-300 py-2 pl-9 pr-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#F97316]"
            />
          </div>
          <button
            type="submit"
            className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-600 hover:bg-gray-50"
          >
            Buscar
          </button>
        </form>

        {/* Category pills */}
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((cat) => {
            const isActive = category === cat.value
            return (
              <Link
                key={cat.value}
                href={buildHref({ category: cat.value })}
                className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                  isActive
                    ? cat.value === 'todas'
                      ? 'bg-[#F97316] text-white border-[#F97316]'
                      : (cat.activeClass ?? 'bg-[#F97316] text-white border-[#F97316]')
                    : 'border-gray-200 bg-white text-gray-600 hover:bg-gray-50'
                }`}
              >
                {cat.label}
              </Link>
            )
          })}
        </div>

        {/* Exchange group tag filter */}
        {allTags.length > 0 && (
          <form method="GET" className="flex items-center gap-2">
            {search && <input type="hidden" name="search" value={search} />}
            {category !== 'todas' && <input type="hidden" name="category" value={category} />}
            <span className="text-xs text-gray-500 shrink-0">Grupo de intercambio:</span>
            <select
              name="tag"
              defaultValue={tag}
              onChange={(e) => {
                // Handled via form submit; a button is needed for no-JS but
                // for JS users we auto-submit on change via the form below.
                // Using a hidden submit trick isn't reliable, so we keep the button.
                void e
              }}
              className="rounded-lg border border-gray-300 py-1.5 pl-2 pr-7 text-xs focus:outline-none focus:ring-2 focus:ring-[#F97316]"
            >
              <option value="todos">Todos</option>
              {allTags.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
            <button
              type="submit"
              className="rounded-lg border border-gray-200 bg-white px-2 py-1.5 text-xs text-gray-600 hover:bg-gray-50"
            >
              Filtrar
            </button>
          </form>
        )}

        {/* Result count */}
        <p className="text-xs text-gray-400">
          {filtered.length} receta{filtered.length !== 1 ? 's' : ''}
        </p>
      </div>

      {/* ── Grid or no-results ───────────────────────────────────────────────── */}
      {filtered.length === 0 ? (
        <p className="rounded-xl border border-dashed border-gray-200 bg-gray-50 py-10 text-center text-sm text-gray-400">
          No se encontraron recetas con esos filtros.
        </p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filtered.map((recipe) => (
            <RecipeCard
              key={recipe.id}
              id={recipe.id}
              title={recipe.title}
              description={recipe.description}
              category={recipe.category}
              prep_time_minutes={recipe.prep_time_minutes}
              cook_time_minutes={recipe.cook_time_minutes}
              servings={recipe.servings}
              calories_per_serving={recipe.calories_per_serving}
              tags={recipe.tags}
              is_public={recipe.is_public ?? false}
            />
          ))}
        </div>
      )}
    </div>
  )
}
