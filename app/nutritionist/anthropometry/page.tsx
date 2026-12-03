import { requireRole } from '@/lib/actions/auth'
import { getPatientsWithLastMeasurement } from '@/lib/db/queries/nutritionist'
import { PageHeader } from '@/components/shared/PageHeader'
import { EmptyState } from '@/components/shared/EmptyState'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Scale, Plus, TrendingUp } from 'lucide-react'
import { formatDate } from '@/lib/utils'

function getAge(dob: string | null): string {
  if (!dob) return '—'
  const now = new Date()
  const birth = new Date(dob)
  return `${now.getFullYear() - birth.getFullYear()} años`
}

function daysSince(dateStr: string): number {
  const now = new Date()
  const date = new Date(dateStr)
  return Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24))
}

export default async function AnthropometryPage() {
  const current = await requireRole(['nutritionist', 'super_admin'])
  const nutritionistId = current.nutritionist?.id

  if (!nutritionistId) return <div>Perfil no encontrado</div>

  const patients = await getPatientsWithLastMeasurement(nutritionistId)

  return (
    <div className="space-y-6">
      <PageHeader
        title="Antropometría"
        description="Evaluaciones ISAK — Fraccionamiento 5 masas Kerr · Referencia ARGOREF"
      />

      {patients.length === 0 ? (
        <EmptyState
          icon={<Scale className="h-6 w-6" />}
          title="Sin pacientes activos"
          description="Agregá pacientes para comenzar las evaluaciones antropométricas"
          action={{ label: 'Nuevo paciente', href: '/nutritionist/patients/new' }}
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-gray-200/80 bg-white shadow-[0_1px_4px_0_rgba(0,0,0,0.04)]">
          <div className="border-b border-gray-100 px-5 py-4">
            <p className="text-base text-gray-500">
              {patients.length} paciente{patients.length !== 1 ? 's' : ''} activos ·
              seleccioná uno para ver o cargar una evaluación
            </p>
          </div>
          <table className="w-full text-base">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-5 py-3 text-left text-sm font-medium text-gray-500">Paciente</th>
                <th className="px-5 py-3 text-left text-sm font-medium text-gray-500">Sexo / Edad</th>
                <th className="px-5 py-3 text-left text-sm font-medium text-gray-500">Última medición</th>
                <th className="px-5 py-3 text-right text-sm font-medium text-gray-500 w-40">Acción</th>
              </tr>
            </thead>
            <tbody>
              {patients.map((p, i) => {
                const last = p.lastMeasurement
                const days = last ? daysSince(last.measured_at) : null
                const isRecent = days !== null && days <= 30
                const isStale = days !== null && days > 90

                return (
                  <tr key={p.id} className={`border-b border-gray-50 ${i % 2 === 1 ? 'bg-gray-50/50' : ''}`}>
                    <td className="px-5 py-3">
                      <Link
                        href={`/nutritionist/patients/${p.id}`}
                        className="font-medium text-gray-900 hover:text-[#F97316]"
                      >
                        {p.first_name} {p.last_name}
                      </Link>
                    </td>
                    <td className="px-5 py-3 text-gray-500">
                      {p.sex === 'female' ? 'Femenino' : p.sex === 'male' ? 'Masculino' : '—'}
                      {p.date_of_birth ? ` · ${getAge(p.date_of_birth)}` : ''}
                    </td>
                    <td className="px-5 py-3">
                      {last ? (
                        <div className="flex items-center gap-2">
                          <span className="text-gray-700">{formatDate(last.measured_at)}</span>
                          {last.weight_kg && (
                            <span className="text-gray-400">
                              {parseFloat(last.weight_kg).toFixed(1)} kg
                            </span>
                          )}
                          <Badge
                            className={
                              isRecent
                                ? 'bg-[#FED7AA]/60 text-[#EA580C]'
                                : isStale
                                ? 'bg-red-100 text-red-700'
                                : 'bg-yellow-100 text-yellow-700'
                            }
                          >
                            {days === 0 ? 'Hoy' : `Hace ${days}d`}
                          </Badge>
                        </div>
                      ) : (
                        <span className="text-gray-400 italic">Sin mediciones</span>
                      )}
                    </td>
                    <td className="px-5 py-3 text-right">
                      <div className="flex items-center justify-end gap-2">
                        {last && (
                          <Link href={`/nutritionist/patients/${p.id}?tab=measurements`}>
                            <Button variant="ghost" size="sm" className="text-sm">
                              <TrendingUp className="mr-1 h-3 w-3" />
                              Evolución
                            </Button>
                          </Link>
                        )}
                        <Link href={`/nutritionist/patients/${p.id}?tab=measurements`}>
                          <Button size="sm" variant="outline" className="text-sm">
                            <Plus className="mr-1 h-3 w-3" />
                            Medir
                          </Button>
                        </Link>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
