import { NextResponse } from 'next/server'
import { requireRole } from '@/lib/actions/auth'
import { getPatientsForExport } from '@/lib/db/queries/nutritionist'

function fmtDate(date: Date | string | null | undefined): string {
  if (!date) return ''
  const d = typeof date === 'string' ? new Date(date) : date
  return d.toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit', year: 'numeric' })
}

function fmtNum(val: string | number | null | undefined): string {
  if (val == null || val === '') return ''
  const n = typeof val === 'string' ? parseFloat(val) : val
  if (isNaN(n)) return ''
  return n.toFixed(2).replace('.', ',')
}

export async function GET() {
  try {
    const current = await requireRole(['nutritionist', 'super_admin'])
    const patients = await getPatientsForExport(current.nutritionist!.id)

    const headers = [
      '#',
      'Apellido',
      'Nombre',
      'Email',
      'Teléfono',
      'Fecha inicio',
      'Plan activo',
      'Última medición',
      'Peso (kg)',
      'IMC',
      'Estado',
    ]

    const rows = patients.map((p, i) => [
      i + 1,
      p.last_name,
      p.first_name,
      p.email ?? '',
      p.phone ?? '',
      fmtDate(p.created_at),
      p.activePlanTitle ?? '',
      p.lastMeasurement ? fmtDate(p.lastMeasurement.measured_at) : '',
      p.lastMeasurement?.weight_kg ? fmtNum(p.lastMeasurement.weight_kg) : '',
      p.lastMeasurement?.bmi ? fmtNum(p.lastMeasurement.bmi) : '',
      p.is_active ? 'Activo' : 'Inactivo',
    ])

    const csvLines = [headers, ...rows]
      .map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(';'))
      .join('\r\n')

    const BOM = '﻿'
    const csv = BOM + csvLines

    return new Response(csv, {
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="pacientes-${new Date().toISOString().slice(0, 10)}.csv"`,
      },
    })
  } catch {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
}
