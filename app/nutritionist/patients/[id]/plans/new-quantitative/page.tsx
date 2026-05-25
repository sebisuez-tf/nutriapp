import { requireRole } from '@/lib/actions/auth'
import { getPatientWithClinicalRecord } from '@/lib/db/queries/patient'
import { getExchangeGroupsWithFoods } from '@/lib/actions/exchanges'
import { getMeasurementsByPatientId } from '@/lib/db/queries/patient'
import { notFound } from 'next/navigation'
import { QuantitativePlanEditor } from '@/components/nutritionist/QuantitativePlanEditor'

export default async function NewQuantitativePlanPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  await requireRole(['nutritionist', 'super_admin'])

  const [patientData, exchangeGroups, measurements] = await Promise.all([
    getPatientWithClinicalRecord(id),
    getExchangeGroupsWithFoods(),
    getMeasurementsByPatientId(id),
  ])

  if (!patientData) notFound()

  const { patient } = patientData

  const lastMeasurement = measurements.length > 0 ? measurements[measurements.length - 1] : null

  const initialWeight = lastMeasurement?.weight_kg
    ? parseFloat(lastMeasurement.weight_kg)
    : null

  const initialHeight = lastMeasurement?.height_cm
    ? parseFloat(lastMeasurement.height_cm)
    : null

  let initialAge: number | null = null
  if (patient.date_of_birth) {
    const birth = new Date(patient.date_of_birth)
    const today = new Date()
    let age = today.getFullYear() - birth.getFullYear()
    const m = today.getMonth() - birth.getMonth()
    if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) age--
    initialAge = age
  }

  const initialSex: 'male' | 'female' =
    patient.sex === 'male' || patient.sex === 'female' ? patient.sex : 'female'

  return (
    <QuantitativePlanEditor
      patientId={id}
      patientName={`${patient.first_name} ${patient.last_name}`}
      exchangeGroups={exchangeGroups.map((g) => ({
        code: g.code,
        name: g.name,
        display_order: g.display_order,
        carbs_g: parseFloat(g.carbs_g),
        protein_g: parseFloat(g.protein_g),
        fat_g: parseFloat(g.fat_g),
        kcal: parseFloat(g.kcal),
      }))}
      initialWeight={initialWeight}
      initialHeight={initialHeight}
      initialAge={initialAge}
      initialSex={initialSex}
    />
  )
}
