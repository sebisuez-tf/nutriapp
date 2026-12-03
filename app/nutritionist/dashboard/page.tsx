import { requireRole } from '@/lib/actions/auth'
import {
  getPatientCount,
  getUpcomingAppointments,
  getRecentMeasurements,
  getPatientsWithExpiringAccess,
  getMeasurementsThisMonth,
} from '@/lib/db/queries/nutritionist'
import { PageHeader } from '@/components/shared/PageHeader'
import { EmptyState } from '@/components/shared/EmptyState'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { formatDate, formatDateTime } from '@/lib/utils'
import {
  Users,
  Calendar,
  AlertTriangle,
  TrendingUp,
  Clock,
  UserPlus,
  Activity,
  FileText,
  Scale,
} from 'lucide-react'

export default async function NutritionistDashboardPage() {
  const current = await requireRole(['nutritionist', 'super_admin'])
  const nutritionistId = current.nutritionist?.id

  if (!nutritionistId) {
    return <div className="p-8 text-base text-gray-500">Perfil de nutricionista no encontrado</div>
  }

  const [patientCount, upcomingAppointments, recentMeasurements, expiringPatients, measurementsThisMonth] =
    await Promise.all([
      getPatientCount(nutritionistId),
      getUpcomingAppointments(nutritionistId, 7),
      getRecentMeasurements(nutritionistId, 5),
      getPatientsWithExpiringAccess(nutritionistId, 7),
      getMeasurementsThisMonth(nutritionistId),
    ])

  const todayAppointments = upcomingAppointments.filter((a) => {
    const apptDate = new Date(a.scheduled_at).toDateString()
    return apptDate === new Date().toDateString()
  })

  const firstName = current.profile.full_name.split(' ')[0]

  return (
    <div className="space-y-8">
      <PageHeader
        title={`Hola, ${firstName}`}
        description="Resumen de tu práctica"
        action={
          <Link href="/nutritionist/patients/new">
            <Button size="sm">
              <UserPlus className="mr-1.5 h-4 w-4" />
              Nuevo paciente
            </Button>
          </Link>
        }
      />

      {/* Expiring access alert */}
      {expiringPatients.length > 0 && (
        <div className="flex items-start gap-3 rounded-xl border border-orange-200/60 bg-orange-50/60 px-4 py-3.5">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#F97316]" />
          <div className="flex-1 min-w-0">
            <p className="text-base font-medium text-gray-900">
              {expiringPatients.length} paciente{expiringPatients.length > 1 ? 's' : ''} con acceso por vencer
            </p>
            <p className="mt-0.5 text-sm text-gray-500">
              {expiringPatients.map((p) => `${p.first_name} ${p.last_name}`).join(' · ')}
            </p>
          </div>
          <Link href="/nutritionist/patients?filter=expiring">
            <Button variant="ghost" size="sm" className="text-[#F97316] hover:text-[#EA580C]">
              Ver
            </Button>
          </Link>
        </div>
      )}

      {/* Stats Grid */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {/* Pacientes activos */}
        <div className="rounded-xl border border-gray-200/80 bg-white p-5 shadow-[0_1px_4px_0_rgba(0,0,0,0.04)]">
          <p className="text-[11px] font-medium uppercase tracking-wide text-gray-400">Pacientes</p>
          <p className="mt-2 text-3xl font-bold text-gray-900">{patientCount.active}</p>
          <p className="mt-1 text-sm text-gray-400">{patientCount.total} total</p>
          <div className="mt-4 flex h-8 w-8 items-center justify-center rounded-lg bg-[#FED7AA]/50">
            <Users className="h-4 w-4 text-[#F97316]" />
          </div>
        </div>

        {/* Turnos hoy */}
        <div className="rounded-xl border border-gray-200/80 bg-white p-5 shadow-[0_1px_4px_0_rgba(0,0,0,0.04)]">
          <p className="text-[11px] font-medium uppercase tracking-wide text-gray-400">Turnos hoy</p>
          <p className="mt-2 text-3xl font-bold text-gray-900">{todayAppointments.length}</p>
          <p className="mt-1 text-sm text-gray-400">{upcomingAppointments.length} próx. 7 días</p>
          <div className="mt-4 flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50">
            <Calendar className="h-4 w-4 text-blue-500" />
          </div>
        </div>

        {/* Mediciones del mes */}
        <div className="rounded-xl border border-gray-200/80 bg-white p-5 shadow-[0_1px_4px_0_rgba(0,0,0,0.04)]">
          <p className="text-[11px] font-medium uppercase tracking-wide text-gray-400">Mediciones</p>
          <p className="mt-2 text-3xl font-bold text-gray-900">{measurementsThisMonth}</p>
          <p className="mt-1 text-sm text-gray-400">Este mes</p>
          <div className="mt-4 flex h-8 w-8 items-center justify-center rounded-lg bg-violet-50">
            <Scale className="h-4 w-4 text-violet-500" />
          </div>
        </div>

        {/* Vencimientos */}
        <div className="rounded-xl border border-gray-200/80 bg-white p-5 shadow-[0_1px_4px_0_rgba(0,0,0,0.04)]">
          <p className="text-[11px] font-medium uppercase tracking-wide text-gray-400">Vencimientos</p>
          <p className="mt-2 text-3xl font-bold text-gray-900">{expiringPatients.length}</p>
          <p className="mt-1 text-sm text-gray-400">Próximos 7 días</p>
          <div className="mt-4 flex h-8 w-8 items-center justify-center rounded-lg bg-amber-50">
            <AlertTriangle className="h-4 w-4 text-amber-500" />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Próximos Turnos */}
        <div className="rounded-xl border border-gray-200/80 bg-white p-6 shadow-[0_1px_4px_0_rgba(0,0,0,0.04)]">
          <div className="mb-5 flex items-center justify-between">
            <h2 className="text-base font-semibold text-gray-900">Próximos Turnos</h2>
            <Link href="/nutritionist/appointments">
              <Button variant="ghost" size="sm" className="text-sm text-gray-400 hover:text-gray-700">
                Ver todos
              </Button>
            </Link>
          </div>

          {upcomingAppointments.length === 0 ? (
            <EmptyState
              icon={<Calendar className="h-5 w-5" />}
              title="Sin turnos próximos"
              action={{ label: 'Agendar turno', href: '/nutritionist/appointments' }}
            />
          ) : (
            <div className="space-y-1">
              {upcomingAppointments.slice(0, 5).map((appt) => (
                <div
                  key={appt.id}
                  className="flex items-center gap-3 rounded-lg px-3 py-2.5 transition-colors hover:bg-gray-50"
                >
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-50">
                    <Clock className="h-3.5 w-3.5 text-blue-500" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="truncate text-base font-medium text-gray-900">
                      {appt.patient_first_name} {appt.patient_last_name}
                    </p>
                    <p className="text-sm text-gray-400">
                      {formatDateTime(appt.scheduled_at)} · {appt.duration_minutes} min
                    </p>
                  </div>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                      appt.status === 'confirmed'
                        ? 'bg-[#FED7AA]/60 text-[#EA580C]'
                        : 'bg-gray-100 text-gray-500'
                    }`}
                  >
                    {appt.status === 'confirmed' ? 'Confirmado' : 'Agendado'}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Mediciones Recientes */}
        <div className="rounded-xl border border-gray-200/80 bg-white p-6 shadow-[0_1px_4px_0_rgba(0,0,0,0.04)]">
          <div className="mb-5 flex items-center justify-between">
            <h2 className="text-base font-semibold text-gray-900">Mediciones Recientes</h2>
            <Link href="/nutritionist/anthropometry">
              <Button variant="ghost" size="sm" className="text-sm text-gray-400 hover:text-gray-700">
                Ver todas
              </Button>
            </Link>
          </div>

          {recentMeasurements.length === 0 ? (
            <EmptyState
              icon={<Activity className="h-5 w-5" />}
              title="Sin mediciones registradas"
              description="Las mediciones ISAK de tus pacientes aparecerán aquí"
            />
          ) : (
            <div className="space-y-1">
              {recentMeasurements.map((m) => (
                <div
                  key={m.id}
                  className="flex items-center gap-3 rounded-lg px-3 py-2.5 transition-colors hover:bg-gray-50"
                >
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#FED7AA]/50">
                    <TrendingUp className="h-3.5 w-3.5 text-[#F97316]" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="truncate text-base font-medium text-gray-900">
                      {m.patient_first_name} {m.patient_last_name}
                    </p>
                    <p className="text-sm text-gray-400">
                      {formatDate(m.measured_at)}
                      {m.weight_kg ? ` · ${parseFloat(m.weight_kg).toFixed(1)} kg` : ''}
                      {m.bmi ? ` · IMC ${parseFloat(m.bmi).toFixed(1)}` : ''}
                    </p>
                  </div>
                  <Link href={`/nutritionist/patients/${m.patient_id}`}>
                    <Button variant="ghost" size="sm" className="text-sm text-gray-400 hover:text-gray-700">
                      Ver
                    </Button>
                  </Link>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Acciones Rápidas */}
      <div className="rounded-xl border border-gray-200/80 bg-white p-6 shadow-[0_1px_4px_0_rgba(0,0,0,0.04)]">
        <h2 className="mb-4 text-base font-semibold text-gray-900">Acciones Rápidas</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Link href="/nutritionist/patients/new">
            <button className="group flex h-auto w-full flex-col items-center gap-2.5 rounded-xl border border-gray-200/80 bg-[#FAFAFA] px-4 py-4 text-center transition-all hover:border-[#F97316]/30 hover:bg-[#FFF7ED]">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#FED7AA]/50 transition-colors group-hover:bg-[#F97316]/10">
                <UserPlus className="h-4 w-4 text-[#F97316]" />
              </div>
              <span className="text-sm font-medium text-gray-600 group-hover:text-gray-900">Nuevo paciente</span>
            </button>
          </Link>
          <Link href="/nutritionist/appointments">
            <button className="group flex h-auto w-full flex-col items-center gap-2.5 rounded-xl border border-gray-200/80 bg-[#FAFAFA] px-4 py-4 text-center transition-all hover:border-blue-200 hover:bg-blue-50/40">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-50 transition-colors group-hover:bg-blue-100/60">
                <Calendar className="h-4 w-4 text-blue-500" />
              </div>
              <span className="text-sm font-medium text-gray-600 group-hover:text-gray-900">Agendar turno</span>
            </button>
          </Link>
          <Link href="/nutritionist/plans/new">
            <button className="group flex h-auto w-full flex-col items-center gap-2.5 rounded-xl border border-gray-200/80 bg-[#FAFAFA] px-4 py-4 text-center transition-all hover:border-violet-200 hover:bg-violet-50/40">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-violet-50 transition-colors group-hover:bg-violet-100/60">
                <FileText className="h-4 w-4 text-violet-500" />
              </div>
              <span className="text-sm font-medium text-gray-600 group-hover:text-gray-900">Nuevo plan</span>
            </button>
          </Link>
          <Link href="/nutritionist/anthropometry">
            <button className="group flex h-auto w-full flex-col items-center gap-2.5 rounded-xl border border-gray-200/80 bg-[#FAFAFA] px-4 py-4 text-center transition-all hover:border-[#F97316]/30 hover:bg-[#FFF7ED]">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#FED7AA]/50 transition-colors group-hover:bg-[#F97316]/10">
                <Scale className="h-4 w-4 text-[#F97316]" />
              </div>
              <span className="text-sm font-medium text-gray-600 group-hover:text-gray-900">Nueva medición</span>
            </button>
          </Link>
        </div>
      </div>
    </div>
  )
}
