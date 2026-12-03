import { NextRequest, NextResponse } from 'next/server'
import { renderToBuffer } from '@react-pdf/renderer'
import React from 'react'
import { requireRole } from '@/lib/actions/auth'
import {
  getPatientWithClinicalRecord,
  getMeasurementsByPatientId,
  getActiveMealPlan,
} from '@/lib/db/queries/patient'
import { getNutritionistWithProfile } from '@/lib/db/queries/nutritionist'
import { PatientReportDocument } from '@/lib/pdf/documents/PatientReportDocument'

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const current = await requireRole(['nutritionist', 'super_admin'])
    const { id } = await params

    const [patientData, measurements, activePlan, nutri] = await Promise.all([
      getPatientWithClinicalRecord(id),
      getMeasurementsByPatientId(id),
      getActiveMealPlan(id),
      getNutritionistWithProfile(current.nutritionist!.id),
    ])

    if (!patientData) return NextResponse.json({ error: 'Not found' }, { status: 404 })

    const branding = {
      businessName: nutri?.nutritionist.business_name ?? current.profile.full_name,
      logoUrl: nutri?.nutritionist.logo_url ?? null,
      primaryColor: nutri?.nutritionist.primary_color ?? '#F97316',
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const buffer = await renderToBuffer(React.createElement(PatientReportDocument, {
      patient: patientData.patient,
      clinicalRecord: patientData.clinicalRecord,
      measurements,
      activePlan,
      branding,
    }) as any)

    const safeName = `${patientData.patient.last_name}-${patientData.patient.first_name}`
      .replace(/\s+/g, '-')
      .toLowerCase()

    return new Response(new Uint8Array(buffer), {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="ficha-${safeName}.pdf"`,
      },
    })
  } catch {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
}
