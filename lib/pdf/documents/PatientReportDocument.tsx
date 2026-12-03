import React from 'react'
import { Document, Page, View, Text, StyleSheet } from '@react-pdf/renderer'
import {
  PdfHeader,
  PdfDivider,
  SectionTitle,
  InfoRow,
  PdfFooter,
  PdfLineChart,
  TableRow,
  fmtDate,
  fmtNum,
  calcAge,
  SEX_LABEL,
  Branding,
} from '../shared'
import { COLORS, PAGE } from '../theme'

// ── Props ─────────────────────────────────────────────────────────────────────

interface PatientReportProps {
  patient: {
    first_name: string
    last_name: string
    email?: string | null
    phone?: string | null
    // Drizzle date() columns come back as strings from PostgreSQL
    date_of_birth?: string | null
    sex?: string | null
    occupation?: string | null
    city?: string | null
    is_active: boolean
    // Drizzle timestamp() columns come back as Date objects
    created_at: Date
    notes?: string | null
  }
  clinicalRecord: {
    main_objective?: string | null
    personal_history?: string | null
    family_history?: string | null
    pathologies?: string[] | null
    medications?: string | null
    allergies?: string[] | null
    intolerances?: string[] | null
    eating_habits?: string | null
    physical_activity?: string | null
    current_sport?: string | null
    training_frequency?: string | null
    dietary_pattern?: string | null
  } | null
  measurements: Array<{
    // Drizzle date() column — returns string
    measured_at: string
    weight_kg?: string | null
    height_cm?: string | null
    bmi?: string | null
    body_fat_percentage?: string | null
    muscle_mass_kg?: string | null
    waist_circumference?: string | null
    skinfold_sum_6?: string | null
    adipose_mass_pct?: string | null
    muscle_mass_isak_pct?: string | null
  }>
  activePlan: {
    plan: {
      title: string
      total_calories?: number | null
      total_protein_g?: string | null
      total_carbs_g?: string | null
      total_fat_g?: string | null
    }
    slots: Array<{ id: string; name: string; time_of_day?: string | null }>
    itemsBySlot: Record<
      string,
      Array<{ food_name: string; quantity?: string | null; unit?: string | null }>
    >
  } | null
  branding: Branding
}

// ── Styles ────────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  page: {
    fontFamily: 'Helvetica',
    paddingTop: PAGE.paddingTop,
    paddingBottom: PAGE.paddingBottom,
    paddingHorizontal: PAGE.padding,
    fontSize: 8,
    color: COLORS.text,
  },
  twoCol: {
    flexDirection: 'row',
    gap: 20,
    marginBottom: 8,
  },
  col: {
    flex: 1,
  },
  miniBoxRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 6,
    marginBottom: 4,
  },
  miniBox: {
    flex: 1,
    borderRadius: 4,
    paddingVertical: 7,
    paddingHorizontal: 8,
    backgroundColor: COLORS.primaryVeryLight,
    borderWidth: 0.5,
    borderColor: COLORS.primaryLight,
  },
  miniBoxLabel: {
    fontSize: 7,
    color: COLORS.textSecondary,
    marginBottom: 2,
  },
  miniBoxValue: {
    fontSize: 13,
    fontFamily: 'Helvetica-Bold',
    color: COLORS.primary,
  },
  statusBadge: {
    borderRadius: 4,
    paddingVertical: 2,
    paddingHorizontal: 6,
    alignSelf: 'flex-start',
  },
  notesBox: {
    backgroundColor: COLORS.bg,
    borderRadius: 4,
    padding: 8,
    marginTop: 4,
    borderWidth: 0.5,
    borderColor: COLORS.border,
  },
  notesText: {
    fontSize: 8,
    color: COLORS.textSecondary,
    lineHeight: 1.4,
  },
  chartLabel: {
    fontSize: 7,
    color: COLORS.textSecondary,
    marginBottom: 4,
    marginTop: 2,
  },
  emptyText: {
    fontSize: 8,
    color: COLORS.textMuted,
    marginTop: 6,
    fontStyle: 'italic',
  },
  planTitle: {
    fontSize: 10,
    fontFamily: 'Helvetica-Bold',
    color: COLORS.text,
    marginBottom: 6,
  },
  macrosRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 10,
  },
  macroBox: {
    borderRadius: 4,
    paddingVertical: 5,
    paddingHorizontal: 8,
    backgroundColor: COLORS.bg,
    borderWidth: 0.5,
    borderColor: COLORS.border,
  },
  macroLabel: {
    fontSize: 6,
    color: COLORS.textSecondary,
    marginBottom: 1,
  },
  macroValue: {
    fontSize: 9,
    fontFamily: 'Helvetica-Bold',
    color: COLORS.text,
  },
  slotBlock: {
    marginBottom: 8,
  },
  slotHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 3,
  },
  slotName: {
    fontSize: 8,
    fontFamily: 'Helvetica-Bold',
    color: COLORS.text,
  },
  slotTime: {
    fontSize: 7,
    color: COLORS.textSecondary,
  },
  slotItem: {
    flexDirection: 'row',
    paddingVertical: 2,
    paddingHorizontal: 8,
    gap: 4,
  },
  slotItemBullet: {
    fontSize: 8,
    color: COLORS.textSecondary,
    width: 8,
  },
  slotItemText: {
    fontSize: 8,
    color: COLORS.text,
    flex: 1,
  },
})

// ── Measurement table columns ─────────────────────────────────────────────────

const MEAS_COL_WIDTHS = [80, 80, 80, 80, 80]
const MEAS_HEADERS = ['Fecha', 'Peso (kg)', 'IMC', '% Grasa', 'Masa musc.']

// ── Document ──────────────────────────────────────────────────────────────────

export function PatientReportDocument({
  patient,
  clinicalRecord,
  measurements,
  activePlan,
  branding,
}: PatientReportProps) {
  const today = new Date()
  const lastName = patient.last_name
  const firstName = patient.first_name
  const primaryColor = branding.primaryColor

  // Last measurement
  const lastMeas = measurements.length > 0 ? measurements[measurements.length - 1] : null

  // Chart data — weight (all entries with non-null weight_kg, sorted ASC)
  const weightChartData = measurements
    .filter((m) => m.weight_kg != null && m.weight_kg !== '')
    .map((m) => ({
      label: fmtDate(m.measured_at),
      value: parseFloat(m.weight_kg!),
    }))

  const fatChartData = measurements
    .filter((m) => m.body_fat_percentage != null && m.body_fat_percentage !== '')
    .map((m) => ({
      label: fmtDate(m.measured_at),
      value: parseFloat(m.body_fat_percentage!),
    }))

  // Table: last 10, newest first
  const tableRows = [...measurements].slice(-10).reverse()

  return (
    <Document>
      <Page size="A4" style={styles.page}>

        {/* ── SECTION 1 — DATOS DEL PACIENTE ──────────────────────────────── */}
        <PdfHeader
          branding={branding}
          title="Ficha del Paciente"
          subtitle={`${firstName} ${lastName} · Generado ${fmtDate(today)}`}
        />

        <PdfDivider />

        {/* 2-column info grid */}
        <View style={styles.twoCol}>
          {/* Left column */}
          <View style={styles.col}>
            <InfoRow label="Nombre" value={`${firstName} ${lastName}`} />
            <InfoRow label="Email" value={patient.email} />
            <InfoRow label="Teléfono" value={patient.phone} />
            <InfoRow
              label="Fecha de nacimiento"
              value={
                patient.date_of_birth
                  ? `${fmtDate(patient.date_of_birth)} (${calcAge(patient.date_of_birth)})`
                  : undefined
              }
            />
            <InfoRow
              label="Sexo"
              value={patient.sex ? (SEX_LABEL[patient.sex] ?? patient.sex) : undefined}
            />
          </View>
          {/* Right column */}
          <View style={styles.col}>
            <InfoRow label="Ocupación" value={patient.occupation} />
            <InfoRow label="Ciudad" value={patient.city} />
            <InfoRow label="Estado" value={patient.is_active ? 'Activo' : 'Inactivo'} />
            <InfoRow label="Paciente desde" value={fmtDate(patient.created_at)} />
          </View>
        </View>

        {/* Patient notes */}
        {patient.notes && (
          <View style={styles.notesBox}>
            <Text style={{ fontSize: 7, fontFamily: 'Helvetica-Bold', color: COLORS.textSecondary, marginBottom: 3 }}>
              Notas
            </Text>
            <Text style={styles.notesText}>{patient.notes}</Text>
          </View>
        )}

        {/* Last measurement mini-boxes */}
        {lastMeas && (
          <>
            <SectionTitle color={primaryColor}>Resumen de mediciones</SectionTitle>
            <View style={styles.miniBoxRow}>
              <View style={styles.miniBox}>
                <Text style={styles.miniBoxLabel}>Peso</Text>
                <Text style={styles.miniBoxValue}>
                  {lastMeas.weight_kg ? `${fmtNum(lastMeas.weight_kg)} kg` : '—'}
                </Text>
              </View>
              <View style={styles.miniBox}>
                <Text style={styles.miniBoxLabel}>IMC</Text>
                <Text style={styles.miniBoxValue}>{fmtNum(lastMeas.bmi)}</Text>
              </View>
              <View style={styles.miniBox}>
                <Text style={styles.miniBoxLabel}>% Grasa</Text>
                <Text style={styles.miniBoxValue}>
                  {lastMeas.body_fat_percentage ? `${fmtNum(lastMeas.body_fat_percentage)}%` : '—'}
                </Text>
              </View>
              <View style={styles.miniBox}>
                <Text style={styles.miniBoxLabel}>Masa muscular</Text>
                <Text style={styles.miniBoxValue}>
                  {lastMeas.muscle_mass_kg ? `${fmtNum(lastMeas.muscle_mass_kg)} kg` : '—'}
                </Text>
              </View>
            </View>
          </>
        )}

        <PdfDivider marginVertical={8} />

        {/* ── SECTION 2 — HISTORIA CLÍNICA ────────────────────────────────── */}
        <SectionTitle color={primaryColor}>Historia Clínica</SectionTitle>

        {clinicalRecord ? (
          <View>
            {clinicalRecord.main_objective && (
              <InfoRow label="Objetivo principal" value={clinicalRecord.main_objective} />
            )}
            {clinicalRecord.personal_history && (
              <InfoRow label="Antecedentes personales" value={clinicalRecord.personal_history} />
            )}
            {clinicalRecord.family_history && (
              <InfoRow label="Antecedentes familiares" value={clinicalRecord.family_history} />
            )}
            {clinicalRecord.pathologies && clinicalRecord.pathologies.length > 0 && (
              <InfoRow label="Patologías" value={clinicalRecord.pathologies.join(', ')} />
            )}
            {clinicalRecord.medications && (
              <InfoRow label="Medicación" value={clinicalRecord.medications} />
            )}
            {clinicalRecord.allergies && clinicalRecord.allergies.length > 0 && (
              <InfoRow label="Alergias" value={clinicalRecord.allergies.join(', ')} />
            )}
            {clinicalRecord.intolerances && clinicalRecord.intolerances.length > 0 && (
              <InfoRow label="Intolerancias" value={clinicalRecord.intolerances.join(', ')} />
            )}
            {clinicalRecord.eating_habits && (
              <InfoRow label="Hábitos alimentarios" value={clinicalRecord.eating_habits} />
            )}
            {clinicalRecord.physical_activity && (
              <InfoRow label="Actividad física" value={clinicalRecord.physical_activity} />
            )}
            {clinicalRecord.current_sport && (
              <InfoRow label="Deporte" value={clinicalRecord.current_sport} />
            )}
            {clinicalRecord.training_frequency && (
              <InfoRow label="Frecuencia entrenamiento" value={clinicalRecord.training_frequency} />
            )}
            {clinicalRecord.dietary_pattern && (
              <InfoRow label="Patrón alimentario" value={clinicalRecord.dietary_pattern} />
            )}
          </View>
        ) : (
          <Text style={styles.emptyText}>Sin historia clínica registrada</Text>
        )}

        <PdfDivider marginVertical={8} />

        {/* ── SECTION 3 — EVOLUCIÓN DE MEDICIONES ─────────────────────────── */}
        <SectionTitle color={primaryColor}>Evolución</SectionTitle>

        {measurements.length === 0 ? (
          <Text style={styles.emptyText}>Sin mediciones registradas</Text>
        ) : (
          <View>
            {/* Weight chart */}
            {weightChartData.length >= 2 && (
              <View>
                <Text style={styles.chartLabel}>Peso (kg)</Text>
                <PdfLineChart data={weightChartData} color={primaryColor} width={460} height={110} />
              </View>
            )}

            {/* Body fat chart */}
            {fatChartData.length >= 2 && (
              <View style={{ marginTop: 8 }}>
                <Text style={styles.chartLabel}>Grasa corporal (%)</Text>
                <PdfLineChart data={fatChartData} color={COLORS.blue} width={460} height={110} />
              </View>
            )}

            {/* Measurements table */}
            <View style={{ marginTop: 10 }}>
              <TableRow
                cells={MEAS_HEADERS}
                widths={MEAS_COL_WIDTHS}
                isHeader
                primaryColor={primaryColor}
              />
              {tableRows.map((m, i) => (
                <TableRow
                  key={i}
                  cells={[
                    fmtDate(m.measured_at),
                    m.weight_kg ? `${fmtNum(m.weight_kg)} kg` : '—',
                    fmtNum(m.bmi),
                    m.body_fat_percentage ? `${fmtNum(m.body_fat_percentage)}%` : '—',
                    m.muscle_mass_kg ? `${fmtNum(m.muscle_mass_kg)} kg` : '—',
                  ]}
                  widths={MEAS_COL_WIDTHS}
                  isEven={i % 2 === 1}
                />
              ))}
            </View>
          </View>
        )}

        <PdfDivider marginVertical={8} />

        {/* ── SECTION 4 — PLAN ALIMENTARIO ACTIVO ─────────────────────────── */}
        <SectionTitle color={primaryColor}>Plan Alimentario Activo</SectionTitle>

        {activePlan ? (
          <View>
            <Text style={styles.planTitle}>{activePlan.plan.title}</Text>

            {/* Macros summary */}
            <View style={styles.macrosRow}>
              {activePlan.plan.total_calories != null && (
                <View style={styles.macroBox}>
                  <Text style={styles.macroLabel}>Calorías</Text>
                  <Text style={styles.macroValue}>{activePlan.plan.total_calories} kcal</Text>
                </View>
              )}
              {activePlan.plan.total_protein_g && (
                <View style={styles.macroBox}>
                  <Text style={styles.macroLabel}>Proteínas</Text>
                  <Text style={styles.macroValue}>{fmtNum(activePlan.plan.total_protein_g)} g</Text>
                </View>
              )}
              {activePlan.plan.total_carbs_g && (
                <View style={styles.macroBox}>
                  <Text style={styles.macroLabel}>Hidratos</Text>
                  <Text style={styles.macroValue}>{fmtNum(activePlan.plan.total_carbs_g)} g</Text>
                </View>
              )}
              {activePlan.plan.total_fat_g && (
                <View style={styles.macroBox}>
                  <Text style={styles.macroLabel}>Grasas</Text>
                  <Text style={styles.macroValue}>{fmtNum(activePlan.plan.total_fat_g)} g</Text>
                </View>
              )}
            </View>

            {/* Slots */}
            {activePlan.slots.map((slot) => {
              const items = activePlan.itemsBySlot[slot.id] ?? []
              return (
                <View key={slot.id} style={styles.slotBlock}>
                  <View style={styles.slotHeader}>
                    <Text style={styles.slotName}>{slot.name}</Text>
                    {slot.time_of_day && (
                      <Text style={styles.slotTime}>{slot.time_of_day.slice(0, 5)}</Text>
                    )}
                  </View>
                  {items.length === 0 ? (
                    <Text style={[styles.slotItemText, { color: COLORS.textMuted, paddingLeft: 8 }]}>
                      Sin alimentos
                    </Text>
                  ) : (
                    items.map((item, idx) => {
                      const qty =
                        item.quantity && item.unit
                          ? ` — ${item.quantity} ${item.unit}`
                          : item.quantity
                          ? ` — ${item.quantity}`
                          : ''
                      return (
                        <View key={idx} style={styles.slotItem}>
                          <Text style={styles.slotItemBullet}>·</Text>
                          <Text style={styles.slotItemText}>
                            {item.food_name}
                            {qty}
                          </Text>
                        </View>
                      )
                    })
                  )}
                </View>
              )
            })}
          </View>
        ) : (
          <Text style={styles.emptyText}>Sin plan activo asignado</Text>
        )}

        <PdfFooter businessName={branding.businessName} />
      </Page>
    </Document>
  )
}
