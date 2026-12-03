import { requireRole } from '@/lib/actions/auth'
import { getPatientById } from '@/lib/db/queries/patient'
import { getMeasurementsByPatientIdWithISAK } from '@/lib/actions/measurements'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft, Activity, BarChart2, Download } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { PageHeader } from '@/components/shared/PageHeader'
import { EmptyState } from '@/components/shared/EmptyState'
import { ISAKMeasurementForm } from '@/components/nutritionist/ISAKMeasurementForm'
import { formatDate } from '@/lib/utils'

// ─── Helpers ─────────────────────────────────────────────────────────────────

function fmt(val: string | null | undefined): string {
  if (!val) return '—'
  const n = parseFloat(val)
  if (isNaN(n)) return '—'
  return n.toFixed(2)
}

function fmtDelta(a: string | null | undefined, b: string | null | undefined): string {
  if (!a || !b) return '—'
  const diff = parseFloat(b) - parseFloat(a)
  if (isNaN(diff)) return '—'
  return (diff >= 0 ? '+' : '') + diff.toFixed(2)
}

function deltaColor(
  val: string | null | undefined,
  first: string | null | undefined,
  metric: string
): string {
  if (!val || !first) return 'text-gray-500'
  const diff = parseFloat(val) - parseFloat(first)
  if (isNaN(diff)) return 'text-gray-500'
  // Adipose going down = good (green); muscle going up = good (green)
  if (metric === 'adipose') return diff <= 0 ? 'text-[#F97316]' : 'text-red-500'
  if (metric === 'muscle') return diff >= 0 ? 'text-[#F97316]' : 'text-red-500'
  return diff === 0 ? 'text-gray-500' : 'text-blue-600'
}

function percentileBand(zScore: number | null): string {
  if (zScore === null) return '—'
  if (zScore < -1.04) return 'Por debajo del percentil 15'
  if (zScore < -0.67) return 'Percentil 15-25'
  if (zScore <= 0.67) return 'Percentil 25-75'
  if (zScore <= 1.04) return 'Percentil 75-85'
  return 'Por encima del percentil 85'
}

// ─── Evolucion table rows ─────────────────────────────────────────────────────

type MeasurementRow = Awaited<ReturnType<typeof getMeasurementsByPatientIdWithISAK>>[number]

const EVOLUTION_METRICS: {
  label: string
  key: keyof MeasurementRow
  deltaKey: string
}[] = [
  { label: 'Peso (kg)', key: 'weight_kg', deltaKey: 'neutral' },
  { label: 'Talla (cm)', key: 'height_cm', deltaKey: 'neutral' },
  { label: 'Σ6 pliegues (mm)', key: 'skinfold_sum_6', deltaKey: 'neutral' },
  { label: 'Masa adiposa (kg)', key: 'adipose_mass_kg', deltaKey: 'adipose' },
  { label: 'Masa adiposa (%)', key: 'adipose_mass_pct', deltaKey: 'adipose' },
  { label: 'Masa muscular ISAK (kg)', key: 'muscle_mass_isak_kg', deltaKey: 'muscle' },
  { label: 'Masa muscular (%)', key: 'muscle_mass_isak_pct', deltaKey: 'muscle' },
  { label: 'Masa residual (kg)', key: 'residual_mass_kg', deltaKey: 'neutral' },
  { label: 'Masa ósea (kg)', key: 'bone_mass_isak_kg', deltaKey: 'neutral' },
  { label: 'IM:O', key: 'im_o_index', deltaKey: 'neutral' },
]

// ─── ARGOREF section ──────────────────────────────────────────────────────────

const MASS_LABELS: { key: string; label: string; zKey: keyof MeasurementRow; kgKey: keyof MeasurementRow; pctKey: keyof MeasurementRow }[] = [
  { key: 'adipose', label: 'Masa adiposa', zKey: 'adipose_z_score', kgKey: 'adipose_mass_kg', pctKey: 'adipose_mass_pct' },
  { key: 'muscle', label: 'Masa muscular', zKey: 'muscle_z_score', kgKey: 'muscle_mass_isak_kg', pctKey: 'muscle_mass_isak_pct' },
  { key: 'residual', label: 'Masa residual', zKey: null as unknown as keyof MeasurementRow, kgKey: 'residual_mass_kg', pctKey: 'residual_mass_pct' },
  { key: 'bone', label: 'Masa ósea', zKey: null as unknown as keyof MeasurementRow, kgKey: 'bone_mass_isak_kg', pctKey: 'bone_mass_isak_pct' },
  { key: 'skin', label: 'Masa piel', zKey: null as unknown as keyof MeasurementRow, kgKey: 'skin_mass_kg', pctKey: 'skin_mass_pct' },
]

// ─── Page ─────────────────────────────────────────────────────────────────────

export default async function PatientAnthropometryPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  await requireRole(['nutritionist', 'super_admin'])

  const [patient, allMeasurements] = await Promise.all([
    getPatientById(id),
    getMeasurementsByPatientIdWithISAK(id),
  ])

  if (!patient) notFound()

  const patientSex: 'male' | 'female' | 'other' = patient.sex ?? 'other'
  const patientName = `${patient.first_name} ${patient.last_name}`

  // Up to 5 most recent for the evolution table
  const recentMeasurements = [...allMeasurements].slice(-5)
  const hasISAK = allMeasurements.some((m) => m.adipose_mass_kg !== null)
  const latestM = recentMeasurements[recentMeasurements.length - 1]
  const firstM = recentMeasurements[0]

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Link href={`/nutritionist/patients/${id}`}>
          <Button variant="ghost" size="sm">
            <ArrowLeft className="mr-1 h-4 w-4" />
            Volver
          </Button>
        </Link>
        <PageHeader
          title={`Antropometría ISAK — ${patientName}`}
          description="Evaluación completa de composición corporal"
        />
        <a href={`/api/export/patient/${id}/anthropometry`} className="ml-auto">
          <Button variant="outline" size="sm">
            <Download className="mr-1 h-4 w-4" />
            Descargar reporte
          </Button>
        </a>
      </div>

      <Tabs defaultValue="nueva">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="evolucion">Evolución</TabsTrigger>
          <TabsTrigger value="nueva">Nueva medición ISAK</TabsTrigger>
        </TabsList>

        {/* Nueva medición */}
        <TabsContent value="nueva" className="pt-6">
          <ISAKMeasurementForm
            patientId={id}
            patientSex={patientSex}
            patientName={patientName}
          />
        </TabsContent>

        {/* Evolución */}
        <TabsContent value="evolucion" className="pt-6 space-y-6">
          {recentMeasurements.length === 0 || !hasISAK ? (
            <EmptyState
              icon={<BarChart2 className="h-6 w-6" />}
              title="Sin evaluaciones ISAK"
              description="Registrá la primera evaluación ISAK para ver la evolución del paciente."
              action={{ label: 'Nueva evaluación ISAK', href: '#nueva' }}
            />
          ) : (
            <>
              {/* Comparative table */}
              <div className="rounded-xl border border-gray-200/80 bg-white shadow-[0_1px_4px_0_rgba(0,0,0,0.04)] overflow-hidden">
                <div className="px-5 py-4 border-b border-gray-100">
                  <h3 className="font-semibold text-gray-900">Tabla comparativa (últimas 5 mediciones)</h3>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-base">
                    <thead>
                      <tr className="border-b border-gray-100 bg-gray-50">
                        <th className="py-2 px-4 text-left text-sm font-medium text-gray-500 min-w-[180px]">
                          Métrica
                        </th>
                        {recentMeasurements.map((m) => (
                          <th
                            key={m.id}
                            className="py-2 px-3 text-right text-sm font-medium text-gray-500 min-w-[90px]"
                          >
                            {formatDate(m.measured_at)}
                          </th>
                        ))}
                        <th className="py-2 px-3 text-right text-sm font-medium text-gray-500 min-w-[70px]">
                          Delta (Δ)
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {EVOLUTION_METRICS.map((metric) => (
                        <tr key={metric.key} className="border-b border-gray-50 hover:bg-gray-50">
                          <td className="py-2 px-4 text-gray-700 font-medium">{metric.label}</td>
                          {recentMeasurements.map((m) => (
                            <td key={m.id} className="py-2 px-3 text-right text-gray-900">
                              {fmt(m[metric.key] as string | null)}
                            </td>
                          ))}
                          <td
                            className={`py-2 px-3 text-right font-medium ${deltaColor(
                              latestM?.[metric.key] as string | null,
                              firstM?.[metric.key] as string | null,
                              metric.deltaKey
                            )}`}
                          >
                            {fmtDelta(
                              firstM?.[metric.key] as string | null,
                              latestM?.[metric.key] as string | null
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* ARGOREF comparison */}
              {latestM && (
                <div className="rounded-xl border border-gray-200/80 bg-white shadow-[0_1px_4px_0_rgba(0,0,0,0.04)] overflow-hidden">
                  <div className="px-5 py-4 border-b border-gray-100">
                    <h3 className="font-semibold text-gray-900">
                      Posición vs ARGOREF (última medición — {formatDate(latestM.measured_at)})
                    </h3>
                    <p className="text-sm text-gray-400 mt-0.5">
                      Referencia poblacional argentina (ARGOREF)
                    </p>
                  </div>
                  <div className="divide-y divide-gray-50">
                    {MASS_LABELS.map((mass) => {
                      const zRaw = mass.zKey ? (latestM[mass.zKey] as string | null) : null
                      const zScore = zRaw ? parseFloat(zRaw) : null
                      const kg = latestM[mass.kgKey] as string | null
                      const pct = latestM[mass.pctKey] as string | null
                      const band = percentileBand(zScore)

                      return (
                        <div key={mass.key} className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 px-5 py-3">
                          <span className="text-base font-medium text-gray-700 min-w-[160px]">
                            {mass.label}
                          </span>
                          <div className="flex items-center gap-6 text-base text-gray-600">
                            <span>
                              <span className="text-gray-400 text-sm">kg: </span>
                              <span className="font-medium">{fmt(kg)}</span>
                            </span>
                            <span>
                              <span className="text-gray-400 text-sm">%: </span>
                              <span className="font-medium">{fmt(pct)}</span>
                            </span>
                            {zScore !== null && (
                              <span>
                                <span className="text-gray-400 text-sm">z: </span>
                                <span className="font-medium">{zScore.toFixed(2)}</span>
                              </span>
                            )}
                            <span
                              className={`text-sm px-2 py-0.5 rounded-full ${
                                band.includes('25-75')
                                  ? 'bg-[#FED7AA]/60 text-[#EA580C]'
                                  : band.includes('debajo')
                                  ? 'bg-blue-100 text-blue-700'
                                  : band.includes('encima')
                                  ? 'bg-orange-100 text-orange-700'
                                  : 'bg-gray-100 text-gray-600'
                              }`}
                            >
                              {band}
                            </span>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>
              )}
            </>
          )}
        </TabsContent>
      </Tabs>
    </div>
  )
}
