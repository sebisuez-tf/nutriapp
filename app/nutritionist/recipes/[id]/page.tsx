import { requireRole } from '@/lib/actions/auth'
import { getRecipeById } from '@/lib/db/queries/recipes'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  ArrowLeft,
  Clock,
  Users,
  Flame,
  ChefHat,
  Globe,
  Lock,
  ClipboardList,
  Utensils,
} from 'lucide-react'

interface RecipeDetailPageProps {
  params: Promise<{ id: string }>
}

const CATEGORY_CONFIG: Record<string, { label: string; className: string }> = {
  desayuno:  { label: 'Desayuno',  className: 'bg-blue-50 text-blue-700 border-blue-200' },
  almuerzo:  { label: 'Almuerzo',  className: 'bg-green-50 text-green-700 border-green-200' },
  cena:      { label: 'Cena',      className: 'bg-purple-50 text-purple-700 border-purple-200' },
  merienda:  { label: 'Merienda',  className: 'bg-yellow-50 text-yellow-700 border-yellow-200' },
  colacion:  { label: 'Colación',  className: 'bg-orange-50 text-orange-700 border-orange-200' },
}

const GROUP_LABELS: Record<string, string> = {
  ALM: 'Almidones',
  LEG: 'Legumbres',
  FR_AZ: 'Frutas y Azúcar',
  VEG: 'Verduras',
  LD: 'Lácteos Descremados',
  LPD: 'Lácteos Parcialmente Desc.',
  LE: 'Lácteos Enteros',
  PROT_DESGR: 'Proteínas Desgrasadas',
  PROT_BG: 'Proteínas Bajas en Grasa',
  PROT_MG: 'Proteínas Mod. en Grasa',
  PROT_AG: 'Proteínas Altas en Grasa',
  GR: 'Grasas',
}

export default async function RecipeDetailPage({ params }: RecipeDetailPageProps) {
  const current = await requireRole(['nutritionist', 'super_admin'])
  const nutritionistId = current.nutritionist?.id
  if (!nutritionistId) return <div>Perfil de nutricionista no encontrado</div>

  const { id } = await params
  const data = await getRecipeById(id, nutritionistId)
  if (!data) notFound()

  const { recipe, ingredients, exchanges } = data
  const totalTime = (recipe.prep_time_minutes ?? 0) + (recipe.cook_time_minutes ?? 0)
  const categoryConfig = recipe.category ? CATEGORY_CONFIG[recipe.category.toLowerCase()] : null
  const steps = recipe.instructions
    ? recipe.instructions.split('\n').filter((s) => s.trim())
    : []

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      {/* Back */}
      <div className="flex items-center gap-3">
        <Link href="/nutritionist/recipes">
          <Button variant="ghost" size="sm" className="gap-1.5">
            <ArrowLeft className="h-4 w-4" />
            Recetas
          </Button>
        </Link>
      </div>

      {/* Header */}
      <div className="rounded-xl border border-gray-200/80 bg-white shadow-[0_1px_4px_0_rgba(0,0,0,0.04)] overflow-hidden">
        {/* Colored band */}
        <div className="flex h-28 items-center justify-center bg-orange-50">
          <ChefHat className="h-16 w-16 text-orange-200" />
        </div>

        <div className="p-6 space-y-4">
          {/* Title + badges */}
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex-1">
              <div className="flex flex-wrap items-center gap-2 mb-2">
                {categoryConfig && (
                  <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${categoryConfig.className}`}>
                    {categoryConfig.label}
                  </span>
                )}
                {recipe.is_public ? (
                  <span className="inline-flex items-center gap-1 rounded-full border border-green-200 bg-green-50 px-2.5 py-0.5 text-xs font-medium text-green-700">
                    <Globe className="h-3 w-3" />
                    Visible para pacientes
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full border border-gray-200 bg-gray-50 px-2.5 py-0.5 text-xs font-medium text-gray-500">
                    <Lock className="h-3 w-3" />
                    Solo para vos
                  </span>
                )}
              </div>
              <h1 className="text-2xl font-bold text-gray-900 leading-tight">{recipe.title}</h1>
              {recipe.description && (
                <p className="mt-1 text-base text-gray-500">{recipe.description}</p>
              )}
            </div>

            {/* Associate to plan button */}
            <Link href={`/nutritionist/plans/new?recipe_id=${recipe.id}`}>
              <Button size="sm" className="shrink-0">
                <ClipboardList className="mr-1.5 h-4 w-4" />
                Asociar a plan
              </Button>
            </Link>
          </div>

          {/* Stats */}
          <div className="flex flex-wrap gap-4 border-t border-gray-100 pt-4 text-sm text-gray-500">
            {totalTime > 0 && (
              <span className="flex items-center gap-1.5">
                <Clock className="h-4 w-4 text-gray-400" />
                <strong className="text-gray-700">{totalTime} min</strong>
                {recipe.prep_time_minutes != null && recipe.cook_time_minutes != null && (
                  <span className="text-gray-400 text-xs">
                    ({recipe.prep_time_minutes} prep + {recipe.cook_time_minutes} cocción)
                  </span>
                )}
              </span>
            )}
            {recipe.servings != null && (
              <span className="flex items-center gap-1.5">
                <Users className="h-4 w-4 text-gray-400" />
                <strong className="text-gray-700">{recipe.servings}</strong> porciones
              </span>
            )}
            {recipe.calories_per_serving && (
              <span className="flex items-center gap-1.5">
                <Flame className="h-4 w-4 text-gray-400" />
                <strong className="text-gray-700">{recipe.calories_per_serving} kcal</strong> / porción
              </span>
            )}
          </div>

          {/* Macros */}
          {(recipe.protein_per_serving || recipe.carbs_per_serving || recipe.fat_per_serving) && (
            <div className="grid grid-cols-3 gap-3 rounded-lg bg-gray-50 p-3 text-center text-sm">
              {recipe.protein_per_serving && (
                <div>
                  <p className="text-xs text-gray-400 uppercase tracking-wide">Proteínas</p>
                  <p className="font-semibold text-gray-800">{recipe.protein_per_serving}g</p>
                </div>
              )}
              {recipe.carbs_per_serving && (
                <div>
                  <p className="text-xs text-gray-400 uppercase tracking-wide">Carbohidratos</p>
                  <p className="font-semibold text-gray-800">{recipe.carbs_per_serving}g</p>
                </div>
              )}
              {recipe.fat_per_serving && (
                <div>
                  <p className="text-xs text-gray-400 uppercase tracking-wide">Grasas</p>
                  <p className="font-semibold text-gray-800">{recipe.fat_per_serving}g</p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Exchange equivalences */}
      {exchanges.length > 0 && (
        <div className="rounded-xl border border-gray-200/80 bg-white p-5 shadow-[0_1px_4px_0_rgba(0,0,0,0.04)]">
          <h2 className="flex items-center gap-2 text-base font-semibold text-gray-900 mb-4">
            <Utensils className="h-4 w-4 text-orange-500" />
            Equivalencias de intercambio
          </h2>
          <div className="flex flex-wrap gap-2">
            {exchanges.map((ex) => (
              <span
                key={ex.id}
                className="inline-flex items-center gap-1.5 rounded-full border border-orange-200 bg-orange-50 px-3 py-1 text-sm font-medium text-orange-700"
              >
                <span className="font-bold">{ex.exchange_count}</span>
                <span className="text-orange-500">×</span>
                {ex.group_name ?? GROUP_LABELS[ex.group_code] ?? ex.group_code}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Ingredients */}
      {ingredients.length > 0 && (
        <div className="rounded-xl border border-gray-200/80 bg-white p-5 shadow-[0_1px_4px_0_rgba(0,0,0,0.04)]">
          <h2 className="text-base font-semibold text-gray-900 mb-4">Ingredientes</h2>
          <ul className="divide-y divide-gray-100">
            {ingredients.map((ing) => (
              <li key={ing.id} className="flex items-center justify-between py-2.5 text-sm">
                <span className="text-gray-700 font-medium">{ing.ingredient_name}</span>
                <span className="text-gray-500">
                  {ing.quantity} {ing.unit}
                  {ing.notes && <span className="ml-1 text-gray-400">— {ing.notes}</span>}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Instructions */}
      {steps.length > 0 && (
        <div className="rounded-xl border border-gray-200/80 bg-white p-5 shadow-[0_1px_4px_0_rgba(0,0,0,0.04)]">
          <h2 className="text-base font-semibold text-gray-900 mb-4">Preparación</h2>
          <ol className="space-y-3">
            {steps.map((step, i) => (
              <li key={i} className="flex gap-3 text-sm text-gray-700 leading-relaxed">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-orange-100 text-xs font-semibold text-orange-600">
                  {i + 1}
                </span>
                <span>{step.replace(/^\d+\.\s*/, '')}</span>
              </li>
            ))}
          </ol>
        </div>
      )}

      {/* Tags */}
      {(recipe.tags ?? []).length > 0 && (
        <div className="flex flex-wrap gap-2 pb-2">
          {(recipe.tags ?? []).map((tag) => (
            <Badge key={tag} variant="secondary" className="text-xs">
              {tag}
            </Badge>
          ))}
        </div>
      )}
    </div>
  )
}
