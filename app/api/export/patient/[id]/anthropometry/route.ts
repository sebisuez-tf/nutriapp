import { NextRequest, NextResponse } from 'next/server'
import { renderToBuffer } from '@react-pdf/renderer'
import React from 'react'
import { requireRole } from '@/lib/actions/auth'
import { getMeasurementsByPatientId, getPatientById } from '@/lib/db/queries/patient'
import { getNutritionistWithProfile } from '@/lib/db/queries/nutritionist'
import { AnthropometryDocument } from '@/lib/pdf/documents/AnthropometryDocument'

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const current = await requireRole(['nutritionist', 'super_admin'])
    const { id } = await params
    const [patient, measurements, nutri] = await Promise.all([
      getPatientById(id),
      getMeasurementsByPatientId(id),
      getNutritionistWithProfile(current.nutritionist!.id),
    ])
    if (!patient) return NextResponse.json({ error: 'Not found' }, { status: 404 })

    const branding = {
      businessName: nutri?.nutritionist.business_name ?? current.profile.full_name,
      logoUrl: nutri?.nutritionist.logo_url ?? null,
      primaryColor: nutri?.nutritionist.primary_color ?? '#F97316',
    }
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const buffer = await renderToBuffer(React.createElement(AnthropometryDocument, { patient, measurements, branding }) as any)
    const safeName = `${patient.last_name}-${patient.first_name}`
      .replace(/\s+/g, '-')
      .toLowerCase()
    return new Response(new Uint8Array(buffer), {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="antropometria-${safeName}.pdf"`,
      },
    })
  } catch {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
}
