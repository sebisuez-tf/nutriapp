import { requireRole } from '@/lib/actions/auth'
import { getPatientByProfileId } from '@/lib/db/queries/patient'
import { getPublicRecipeById } from '@/lib/db/queries/recipes'
import { redirect, notFound } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { ArrowLeft, Clock, Users, Flame, ChefHat } from 'lucide-react'

interface PatientRecipeDetailPageProps {
  params: Promise<{ id: string }>
}

const CATEGORY_CONFIG: Record<string, { label: string; className: string }> = {
  desayuno:  { label: 'Desayuno',  className: 'bg-blue-50 text-blue-700 border-blue-200' },
  almuerzo:  { label: 'Almuerzo',  className: 'bg-green-50 text-green-700 border-green-200' },
  cena:      { label: 'Cena',      className: 'bg-purple-50 text-purple-700 border-purple-200' },
  merienda:  { label: 'Merienda',  className: 'bg-yellow-50 text-yellow-700 border-yellow-200' },
  colacion:  { label: 'Colación',  className: 'bg-orange-50 text-orange-700 border-orange-200' },
}

export default async function PatientRecipeDetailPage({ params }: PatientRecipeDetailPageProps) {
  const current = await requireRole('patient')
  const patient = await getPatientByProfileId(current.profile.id)
  if (!patient) redirect('/login')

  const { id } = await params
  const data = await getPublicRecipeById(id, patient.nutritionist_id)
  if (!data) notFound()

  const { recipe, ingredients, exchanges } = data
  const totalTime = (recipe.prep_time_minutes ?? 0) + (recipe.cook_time_minutes ?? 0)
  const categoryConfig = recipe.category ? CATEGORY_CONFIG[recipe.category.toLowerCase()] : null
  const steps = recipe.instructions
    ? recipe.instructions.split('\n').filter((s) => s.trim())
    : []

  return (
    <div className="mx-auto max-w-2xl space-y-6 pb-10">
      {/* Back */}
      <div className="flex items-center gap-2">
        <Link href="/patient/recipes">
          <Button variant="ghost" size="sm" className="gap-1.5 text-gray-600">
            <ArrowLeft className="h-4 w-4" />
            Mis recetas
          </Button>
        </Link>
      </div>

      {/* Header card */}
      <div className="rounded-2xl border border-gray-200 bg-white shadow-sm overflow-hidden">
        <div className="flex h-24 items-center justify-center bg-orange-50">
          <ChefHat className="h-12 w-12 text-orange-200" />
        </div>

        <div className="p-5 space-y-3">
          {categoryConfig && (
            <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${categoryConfig.className}`}>
              {categoryConfig.label}
            </span>
          )}
          <h1 className="text-xl font-bold text-gray-900">{recipe.title}</h1>
          {recipe.description && (
            <p className="text-sm text-gray-500 leading-relaxed">{recipe.description}</p>
          )}

          {/* Stats */}
          <div className="flex flex-wrap gap-4 border-t border-gray-100 pt-3 text-sm text-gray-500">
            {totalTime > 0 && (
              <span className="flex items-center gap-1.5">
                <Clock className="h-4 w-4" />
                {totalTime} min
              </span>
            )}
            {recipe.servings != null && (
              <span className="flex items-center gap-1.5">
                <Users className="h-4 w-4" />
                {recipe.servings} {recipe.servings === 1 ? 'porción' : 'porciones'}
              </span>
            )}
            {recipe.calories_per_serving && (
              <span className="flex items-center gap-1.5">
                <Flame className="h-4 w-4" />
                {recipe.calories_per_serving} kcal / porción
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Macros */}
      {(recipe.protein_per_serving || recipe.carbs_per_serving || recipe.fat_per_serving) && (
        <div className="grid grid-cols-3 gap-3 text-center">
          {recipe.protein_per_serving && (
            <div className="rounded-xl border border-gray-200 bg-white p-3">
              <p className="text-xs text-gray-400 mb-1">Proteínas</p>
              <p className="text-lg font-bold text-gray-800">{recipe.protein_per_serving}g</p>
            </div>
          )}
          {recipe.carbs_per_serving && (
            <div className="rounded-xl border border-gray-200 bg-white p-3">
              <p className="text-xs text-gray-400 mb-1">Carbohidratos</p>
              <p className="text-lg font-bold text-gray-800">{recipe.carbs_per_serving}g</p>
            </div>
          )}
          {recipe.fat_per_serving && (
            <div className="rounded-xl border border-gray-200 bg-white p-3">
              <p className="text-xs text-gray-400 mb-1">Grasas</p>
              <p className="text-lg font-bold text-gray-800">{recipe.fat_per_serving}g</p>
            </div>
          )}
        </div>
      )}

      {/* Ingredients */}
      {ingredients.length > 0 && (
        <div className="rounded-2xl border border-gray-200 bg-white p-5">
          <h2 className="font-semibold text-gray-900 mb-4">Ingredientes</h2>
          <ul className="divide-y divide-gray-100">
            {ingredients.map((ing) => (
              <li key={ing.id} className="flex items-center justify-between py-2.5 text-sm">
                <span className="text-gray-700">{ing.ingredient_name}</span>
                <span className="text-gray-500 text-right">
                  {ing.quantity} {ing.unit}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Steps */}
      {steps.length > 0 && (
        <div className="rounded-2xl border border-gray-200 bg-white p-5">
          <h2 className="font-semibold text-gray-900 mb-4">Preparación</h2>
          <ol className="space-y-4">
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
    </div>
  )
}
