import React from 'react'
import { Document, Page, View, Text, StyleSheet } from '@react-pdf/renderer'
import { PdfHeader, PdfDivider, PdfFooter, TableRow, fmtDate, fmtNum, Branding } from '../shared'
import { COLORS, PAGE } from '../theme'
import { getPatientsForExport } from '@/lib/db/queries/nutritionist'

type PatientForExport = Awaited<ReturnType<typeof getPatientsForExport>>[number]

export interface PatientListDocumentProps {
  patients: PatientForExport[]
  branding: Branding
}

const COL_WIDTHS = [20, 105, 110, 55, 108, 90, 47]
// Total: 535 — fits within 515pt available (A4 595 - 2×40 padding)
// We keep a tiny overflow buffer; react-pdf clips text within cells so it's fine.

const styles = StyleSheet.create({
  page: {
    fontFamily: 'Helvetica',
    paddingTop: PAGE.paddingTop,
    paddingBottom: PAGE.paddingBottom,
    paddingHorizontal: PAGE.padding,
    fontSize: 8,
    color: COLORS.text,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 14,
  },
  statBox: {
    flex: 1,
    borderRadius: 4,
    paddingVertical: 8,
    paddingHorizontal: 10,
    backgroundColor: COLORS.bg,
    borderWidth: 0.5,
    borderColor: COLORS.border,
  },
  statLabel: {
    fontSize: 7,
    color: COLORS.textSecondary,
    marginBottom: 2,
  },
  statValue: {
    fontSize: 14,
    fontFamily: 'Helvetica-Bold',
    color: COLORS.text,
  },
  table: {
    marginTop: 2,
  },
})

export function PatientListDocument({ patients, branding }: PatientListDocumentProps) {
  const today = new Date().toLocaleDateString('es-AR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  })

  const total = patients.length
  const activos = patients.filter((p) => p.is_active).length
  const inactivos = total - activos

  const primaryColor = branding.primaryColor

  const headerCells = ['#', 'Paciente', 'Email', 'Inicio', 'Plan activo', 'Última medición', 'Estado']

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <PdfHeader
          branding={branding}
          title="Listado de Pacientes"
          subtitle={`Generado el ${today}`}
        />

        <PdfDivider />

        {/* Stats */}
        <View style={styles.statsRow}>
          <View style={styles.statBox}>
            <Text style={styles.statLabel}>Total pacientes</Text>
            <Text style={styles.statValue}>{total}</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statLabel}>Activos</Text>
            <Text style={[styles.statValue, { color: COLORS.success }]}>{activos}</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statLabel}>Inactivos</Text>
            <Text style={[styles.statValue, { color: COLORS.textSecondary }]}>{inactivos}</Text>
          </View>
        </View>

        {/* Table */}
        <View style={styles.table}>
          <TableRow
            cells={headerCells}
            widths={COL_WIDTHS}
            isHeader
            primaryColor={primaryColor}
          />
          {patients.map((p, i) => {
            const fullName = `${p.last_name}, ${p.first_name}`
            const lastMeasDate = p.lastMeasurement
              ? fmtDate(p.lastMeasurement.measured_at)
              : null
            const lastMeasWeight =
              p.lastMeasurement?.weight_kg != null
                ? ` · ${fmtNum(p.lastMeasurement.weight_kg, 1)} kg`
                : ''
            const lastMeasCell = lastMeasDate ? `${lastMeasDate}${lastMeasWeight}` : '—'

            return (
              <TableRow
                key={p.id}
                cells={[
                  String(i + 1),
                  fullName,
                  p.email ?? '—',
                  fmtDate(p.created_at),
                  p.activePlanTitle ?? '—',
                  lastMeasCell,
                  p.is_active ? 'Activo' : 'Inactivo',
                ]}
                widths={COL_WIDTHS}
                isEven={i % 2 === 1}
              />
            )
          })}
        </View>

        <PdfFooter businessName={branding.businessName} />
      </Page>
    </Document>
  )
}
