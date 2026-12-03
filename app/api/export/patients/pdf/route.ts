import { NextResponse } from 'next/server'
import { renderToBuffer } from '@react-pdf/renderer'
import React from 'react'
import { requireRole } from '@/lib/actions/auth'
import { getPatientsForExport, getNutritionistWithProfile } from '@/lib/db/queries/nutritionist'
import { PatientListDocument } from '@/lib/pdf/documents/PatientListDocument'

export async function GET() {
  try {
    const current = await requireRole(['nutritionist', 'super_admin'])
    const nutritionistId = current.nutritionist!.id

    const [patients, nutri] = await Promise.all([
      getPatientsForExport(nutritionistId),
      getNutritionistWithProfile(nutritionistId),
    ])

    const branding = {
      businessName: nutri?.nutritionist.business_name ?? current.profile.full_name,
      logoUrl: nutri?.nutritionist.logo_url ?? null,
      primaryColor: nutri?.nutritionist.primary_color ?? '#F97316',
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const buffer = await renderToBuffer(React.createElement(PatientListDocument, { patients, branding }) as any)

    return new Response(new Uint8Array(buffer), {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="pacientes-${new Date().toISOString().slice(0, 10)}.pdf"`,
      },
    })
  } catch {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
}
