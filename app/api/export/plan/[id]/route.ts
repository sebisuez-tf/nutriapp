import { NextRequest, NextResponse } from 'next/server'
import { renderToBuffer } from '@react-pdf/renderer'
import React from 'react'
import { requireRole } from '@/lib/actions/auth'
import { getMealPlanById, getQuantitativeDistributions, getAllExchangeGroups } from '@/lib/db/queries/plans'
import { getPatientById } from '@/lib/db/queries/patient'
import { getNutritionistWithProfile } from '@/lib/db/queries/nutritionist'
import { MealPlanDocument } from '@/lib/pdf/documents/MealPlanDocument'

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const current = await requireRole(['nutritionist', 'super_admin'])
    const { id } = await params
    const data = await getMealPlanById(id)
    if (!data) return NextResponse.json({ error: 'Not found' }, { status: 404 })

    let distributions: Awaited<ReturnType<typeof getQuantitativeDistributions>> = []
    let exchangeGroupsData: Awaited<ReturnType<typeof getAllExchangeGroups>> = []

    if (data.plan.plan_type === 'quantitative') {
      ;[distributions, exchangeGroupsData] = await Promise.all([
        getQuantitativeDistributions(id),
        getAllExchangeGroups(),
      ])
    }

    const [patient, nutri] = await Promise.all([
      data.plan.patient_id ? getPatientById(data.plan.patient_id) : null,
      getNutritionistWithProfile(current.nutritionist!.id),
    ])

    const branding = {
      businessName: nutri?.nutritionist.business_name ?? current.profile.full_name,
      logoUrl: nutri?.nutritionist.logo_url ?? null,
      primaryColor: nutri?.nutritionist.primary_color ?? '#F97316',
    }
    const patientName = patient
      ? `${patient.first_name} ${patient.last_name}`
      : 'Paciente'

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const buffer = await renderToBuffer(React.createElement(MealPlanDocument, {
      plan: {
        ...data.plan,
        valid_from: data.plan.valid_from ? new Date(data.plan.valid_from) : null,
        valid_until: data.plan.valid_until ? new Date(data.plan.valid_until) : null,
      },
      slots: data.slots,
      itemsBySlot: data.itemsBySlot,
      patientName,
      branding,
      distributions: distributions.length > 0 ? distributions : undefined,
      exchangeGroups: exchangeGroupsData.length > 0 ? exchangeGroupsData : undefined,
    }) as any)
    const safeName = data.plan.title.replace(/[^a-zA-Z0-9]/g, '-').toLowerCase()
    return new Response(new Uint8Array(buffer), {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="plan-${safeName}.pdf"`,
      },
    })
  } catch {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
}
