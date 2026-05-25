import { requireRole } from '@/lib/actions/auth'
import { PageHeader } from '@/components/shared/PageHeader'
import { ChefHat } from 'lucide-react'

// Stub — en desarrollo
export default async function RecipesPage() {
  await requireRole(['nutritionist', 'super_admin'])

  return (
    <div className="space-y-6">
      <PageHeader
        title="Recetas"
        description="Banco de recetas saludables"
      />
      <div className="flex flex-col items-center justify-center rounded-lg border-2 border-dashed border-gray-200 bg-white p-12 text-center">
        <ChefHat className="mb-4 h-12 w-12 text-gray-300" />
        <h3 className="text-lg font-medium text-gray-900">Próximamente</h3>
        <p className="mt-2 text-sm text-gray-500">
          El banco de recetas estará disponible en una próxima versión.
        </p>
      </div>
    </div>
  )
}
