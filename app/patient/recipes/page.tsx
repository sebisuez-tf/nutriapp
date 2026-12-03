import { requireRole } from '@/lib/actions/auth'
import { getPatientByProfileId } from '@/lib/db/queries/patient'
import { getPublicRecipesByNutritionistId } from '@/lib/db/queries/recipes'
import { redirect } from 'next/navigation'
import { EmptyState } from '@/components/shared/EmptyState'
import { ChefHat } from 'lucide-react'
import { RecipesGrid } from '@/components/patient/RecipesGrid'

export default async function PatientRecipesPage() {
  const current = await requireRole('patient')

  const patient = await getPatientByProfileId(current.profile.id)
  if (!patient) redirect('/login')

  const recipes = await getPublicRecipesByNutritionistId(patient.nutritionist_id)

  if (recipes.length === 0) {
    return (
      <div className="mx-auto max-w-2xl">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-900">Recetas de tu nutricionista</h1>
        </div>
        <EmptyState
          icon={<ChefHat className="h-7 w-7" />}
          title="Sin recetas disponibles"
          description="Tu nutricionista no compartió recetas aún"
        />
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Recetas de tu nutricionista</h1>
        <p className="mt-1 text-base text-gray-500">
          {recipes.length} receta{recipes.length !== 1 ? 's' : ''} disponible{recipes.length !== 1 ? 's' : ''}
        </p>
      </div>

      <RecipesGrid recipes={recipes} />
    </div>
  )
}
