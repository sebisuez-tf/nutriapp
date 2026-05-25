import { requireRole } from '@/lib/actions/auth'
import { PageHeader } from '@/components/shared/PageHeader'
import { Utensils } from 'lucide-react'

// Stub — implementación completa en Fase 4
export default async function ExchangesPage() {
  await requireRole(['nutritionist', 'super_admin'])

  return (
    <div className="space-y-6">
      <PageHeader
        title="Intercambios"
        description="Base de datos de intercambios alimentarios argentinos"
      />
      <div className="flex flex-col items-center justify-center rounded-lg border-2 border-dashed border-gray-200 bg-white p-12 text-center">
        <Utensils className="mb-4 h-12 w-12 text-gray-300" />
        <h3 className="text-lg font-medium text-gray-900">Módulo en implementación</h3>
        <p className="mt-2 text-sm text-gray-500">
          Los 12 grupos de intercambios con alimentos típicos argentinos estarán disponibles pronto.
        </p>
      </div>
    </div>
  )
}
