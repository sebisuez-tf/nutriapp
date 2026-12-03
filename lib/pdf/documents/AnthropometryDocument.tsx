import React from 'react'
import { Document, Page, View, Text, StyleSheet, Svg, Rect } from '@react-pdf/renderer'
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

// ─── Types ────────────────────────────────────────────────────────────────────

interface MeasurementRecord {
  measured_at: Date | string
  weight_kg: string | null
  height_cm: string | null
  bmi: string | null
  // Skinfolds
  triceps_skinfold: string | null
  subscapular_skinfold: string | null
  abdominal_skinfold: string | null
  suprailiac_skinfold: string | null
  thigh_skinfold: string | null
  supraspinal_skinfold: string | null
  calf_skinfold: string | null
  skinfold_sum_6: string | null
  // Circumferences
  waist_circumference: string | null
  hip_circumference: string | null
  arm_circumference: string | null
  thigh_circumference: string | null
  calf_circumference: string | null
  // ISAK 5-mass (Kerr)
  skin_mass_kg: string | null
  skin_mass_pct: string | null
  adipose_mass_kg: string | null
  adipose_mass_pct: string | null
  muscle_mass_isak_kg: string | null
  muscle_mass_isak_pct: string | null
  residual_mass_kg: string | null
  residual_mass_pct: string | null
  bone_mass_isak_kg: string | null
  bone_mass_isak_pct: string | null
  mass_sum_kg: string | null
  // Z-scores
  adipose_z_score: string | null
  muscle_z_score: string | null
  // Other
  im_o_index: string | null
  body_fat_percentage: string | null
  muscle_mass_kg: string | null
  basal_metabolic_rate: number | null
  notes: string | null
}

interface AnthropometryDocumentProps {
  patient: {
    first_name: string
    last_name: string
    date_of_birth?: Date | string | null
    sex?: string | null
  }
  measurements: MeasurementRecord[]
  branding: Branding
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function computeDelta(
  first: string | null | undefined,
  last: string | null | undefined
): string | null {
  if (first == null || last == null || first === '' || last === '') return null
  const a = parseFloat(first)
  const b = parseFloat(last)
  if (isNaN(a) || isNaN(b)) return null
  const d = b - a
  return (d >= 0 ? '+' : '') + d.toFixed(1)
}

function deltaColor(delta: string | null): string {
  if (!delta || delta === '—') return COLORS.textMuted
  return delta.startsWith('+') ? COLORS.error : COLORS.blue
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  page: {
    fontFamily: 'Helvetica',
    paddingTop: PAGE.paddingTop,
    paddingBottom: PAGE.paddingBottom,
    paddingHorizontal: PAGE.padding,
    fontSize: 8,
    color: COLORS.text,
  },
  patientBar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    backgroundColor: COLORS.primaryVeryLight,
    paddingVertical: 7,
    paddingHorizontal: 10,
    borderRadius: 4,
    marginBottom: 10,
    gap: 4,
  },
  patientBarItem: {
    fontSize: 8,
    color: COLORS.text,
    marginRight: 16,
  },
  patientBarLabel: {
    fontSize: 7,
    color: COLORS.textSecondary,
    marginRight: 3,
  },
  subGroupHeader: {
    backgroundColor: COLORS.bg,
    paddingVertical: 3,
    paddingHorizontal: 6,
  },
  subGroupText: {
    fontSize: 7,
    fontFamily: 'Helvetica-Bold',
    color: COLORS.textSecondary,
    letterSpacing: 0.4,
  },
  deltaPositive: {
    color: COLORS.error,
  },
  deltaNegative: {
    color: COLORS.blue,
  },
  compBarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 4,
    paddingHorizontal: 6,
    marginBottom: 2,
  },
  compBarLabel: {
    fontSize: 8,
    color: COLORS.text,
    width: 90,
  },
  compBarContainer: {
    flex: 1,
    height: 10,
    backgroundColor: COLORS.borderLight,
    borderRadius: 2,
    marginHorizontal: 8,
  },
  compBarValue: {
    fontSize: 8,
    color: COLORS.textSecondary,
    width: 40,
    textAlign: 'right',
  },
  compBarPct: {
    fontSize: 8,
    color: COLORS.textMuted,
    width: 35,
    textAlign: 'right',
  },
  zScoreRow: {
    flexDirection: 'row',
    gap: 12,
    paddingHorizontal: 6,
    marginTop: 4,
  },
  zScoreBox: {
    backgroundColor: COLORS.bg,
    borderRadius: 3,
    padding: 6,
    borderWidth: 0.5,
    borderColor: COLORS.border,
  },
  zScoreLabel: {
    fontSize: 7,
    color: COLORS.textSecondary,
    marginBottom: 2,
  },
  zScoreValue: {
    fontSize: 10,
    fontFamily: 'Helvetica-Bold',
    color: COLORS.text,
  },
  chartWrapper: {
    marginBottom: 10,
  },
  noDataText: {
    fontSize: 8,
    color: COLORS.textMuted,
    fontStyle: 'italic',
    paddingHorizontal: 6,
    paddingVertical: 8,
  },
  circumferencesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 0,
  },
  circumferenceCell: {
    width: '50%',
  },
})

// ─── Composition bar component ─────────────────────────────────────────────────

const COMP_COLORS: Record<string, string> = {
  muscle: '#3b82f6',
  adipose: '#f59e0b',
  bone: '#9ca3af',
  residual: '#f97316',
  skin: '#e5e7eb',
}

function CompositionBar({
  label,
  colorKey,
  kg,
  pct,
  isEven,
}: {
  label: string
  colorKey: string
  kg: string | null
  pct: string | null
  isEven: boolean
}) {
  const pctNum = pct != null && pct !== '' ? parseFloat(pct) : 0
  const barWidth = isNaN(pctNum) ? 0 : Math.max(0, Math.min(100, pctNum))
  const barColor = COMP_COLORS[colorKey] ?? COLORS.primary

  return (
    <View
      style={[
        styles.compBarRow,
        { backgroundColor: isEven ? COLORS.bg : COLORS.white },
      ]}
    >
      <Text style={styles.compBarLabel}>{label}</Text>
      {/* Bar */}
      <View style={styles.compBarContainer}>
        <Svg width="100%" height={10}>
          <Rect
            x={0}
            y={0}
            width={`${barWidth}%`}
            height={10}
            fill={barColor}
            rx={2}
          />
        </Svg>
      </View>
      <Text style={styles.compBarValue}>{fmtNum(kg)} kg</Text>
      <Text style={styles.compBarPct}>{fmtNum(pct)}%</Text>
    </View>
  )
}

// ─── Document ─────────────────────────────────────────────────────────────────

export function AnthropometryDocument({
  patient,
  measurements,
  branding,
}: AnthropometryDocumentProps) {
  const primaryColor = branding.primaryColor

  // ── Data preparation ────────────────────────────────────────────────────────

  // Last 5, newest first for display
  const last5 = measurements.slice(-5).reverse()
  // For delta: first of all measurements vs. last of all measurements
  const firstM = measurements[0]
  const lastM = measurements[measurements.length - 1]
  const hasDelta = measurements.length >= 2

  // Check sections
  const hasAnySkinfold = measurements.some(
    (m) =>
      m.triceps_skinfold != null ||
      m.subscapular_skinfold != null ||
      m.abdominal_skinfold != null ||
      m.supraspinal_skinfold != null ||
      m.suprailiac_skinfold != null ||
      m.thigh_skinfold != null ||
      m.calf_skinfold != null ||
      m.skinfold_sum_6 != null
  )

  const latestWithKerr = [...measurements]
    .reverse()
    .find((m) => m.adipose_mass_kg != null || m.muscle_mass_isak_kg != null)

  const hasCircumferences =
    lastM != null &&
    (lastM.waist_circumference != null ||
      lastM.hip_circumference != null ||
      lastM.arm_circumference != null ||
      lastM.thigh_circumference != null ||
      lastM.calf_circumference != null)

  // ── Column widths ──────────────────────────────────────────────────────────
  // 515pt total (A4 595 - 2×40). First col = 130, rest split among data cols
  const TOTAL_WIDTH = 515
  const LABEL_COL = 130
  const numDataCols = Math.min(last5.length, 5)
  const deltaColWidth = hasDelta ? 50 : 0
  const remainingWidth = TOTAL_WIDTH - LABEL_COL - deltaColWidth
  const dataCellWidth = numDataCols > 0 ? Math.floor(remainingWidth / numDataCols) : 0

  function buildWidths(): number[] {
    const w: number[] = [LABEL_COL]
    for (let i = 0; i < numDataCols; i++) w.push(dataCellWidth)
    if (hasDelta) w.push(deltaColWidth)
    return w
  }

  const colWidths = buildWidths()

  function buildHeader(): (string | null)[] {
    const cells: (string | null)[] = ['Indicador']
    for (const m of last5) cells.push(fmtDate(m.measured_at))
    if (hasDelta) cells.push('Δ (total)')
    return cells
  }

  function buildRow(
    label: string,
    keyFn: (m: MeasurementRecord) => string | null | undefined
  ): (string | null)[] {
    const cells: (string | null)[] = [label]
    for (const m of last5) cells.push(fmtNum(keyFn(m)))
    if (hasDelta) {
      const delta = computeDelta(keyFn(firstM), keyFn(lastM))
      cells.push(delta ?? '—')
    }
    return cells
  }

  // For delta color rendering we need a custom row instead of TableRow
  // We'll handle color in a dedicated component below

  // ── Evolution chart data ───────────────────────────────────────────────────
  const weightChartData = measurements
    .filter((m) => m.weight_kg != null && m.weight_kg !== '')
    .map((m) => ({ label: fmtDate(m.measured_at), value: parseFloat(m.weight_kg!) }))
    .filter((d) => !isNaN(d.value))

  const fatPctData = measurements
    .filter(
      (m) =>
        (m.body_fat_percentage != null && m.body_fat_percentage !== '') ||
        (m.adipose_mass_pct != null && m.adipose_mass_pct !== '')
    )
    .map((m) => {
      const val = m.body_fat_percentage ?? m.adipose_mass_pct
      return { label: fmtDate(m.measured_at), value: parseFloat(val!) }
    })
    .filter((d) => !isNaN(d.value))

  const hasCharts = weightChartData.length >= 2 || fatPctData.length >= 2

  // ── Patient info bar ───────────────────────────────────────────────────────
  const patientName = `${patient.first_name} ${patient.last_name}`
  const sexLabel = patient.sex ? (SEX_LABEL[patient.sex] ?? patient.sex) : '—'
  const ageLabel = calcAge(patient.date_of_birth)
  const dateRange =
    measurements.length >= 2
      ? `${fmtDate(measurements[0].measured_at)} – ${fmtDate(measurements[measurements.length - 1].measured_at)}`
      : measurements.length === 1
      ? fmtDate(measurements[0].measured_at)
      : '—'

  // ── Skinfold table widths (same logic) ────────────────────────────────────
  const skinfoldColWidths = colWidths

  // ── ISAK metrics ──────────────────────────────────────────────────────────

  type MetricDef = {
    label: string
    fn: (m: MeasurementRecord) => string | null | undefined
    group: 'basic' | 'kerr'
  }

  const METRICS: MetricDef[] = [
    { label: 'Peso (kg)', fn: (m) => m.weight_kg, group: 'basic' },
    { label: 'Talla (cm)', fn: (m) => m.height_cm, group: 'basic' },
    { label: 'Σ6 pliegues', fn: (m) => m.skinfold_sum_6, group: 'basic' },
    { label: 'Masa adiposa (kg)', fn: (m) => m.adipose_mass_kg, group: 'kerr' },
    { label: 'Masa adiposa (%)', fn: (m) => m.adipose_mass_pct, group: 'kerr' },
    { label: 'Masa muscular (kg)', fn: (m) => m.muscle_mass_isak_kg, group: 'kerr' },
    { label: 'Masa muscular (%)', fn: (m) => m.muscle_mass_isak_pct, group: 'kerr' },
    { label: 'Masa ósea (kg)', fn: (m) => m.bone_mass_isak_kg, group: 'kerr' },
    { label: 'Masa residual (kg)', fn: (m) => m.residual_mass_kg, group: 'kerr' },
    { label: 'Masa piel (kg)', fn: (m) => m.skin_mass_kg, group: 'kerr' },
    { label: 'Σ masas (kg)', fn: (m) => m.mass_sum_kg, group: 'kerr' },
    { label: 'Índice M/O', fn: (m) => m.im_o_index, group: 'kerr' },
  ]

  const headerCells = buildHeader()

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        {/* ── Header ─────────────────────────────────────────────────────────── */}
        <PdfHeader
          branding={branding}
          title="Reporte Antropométrico"
          subtitle={`Evaluación ISAK — ${patientName}`}
        />
        <PdfDivider />

        {/* ── Patient bar ─────────────────────────────────────────────────── */}
        <View style={styles.patientBar}>
          <Text style={styles.patientBarItem}>
            <Text style={styles.patientBarLabel}>Paciente: </Text>
            {patientName}
          </Text>
          <Text style={styles.patientBarItem}>
            <Text style={styles.patientBarLabel}>Edad: </Text>
            {ageLabel}
          </Text>
          <Text style={styles.patientBarItem}>
            <Text style={styles.patientBarLabel}>Sexo: </Text>
            {sexLabel}
          </Text>
          <Text style={styles.patientBarItem}>
            <Text style={styles.patientBarLabel}>Mediciones: </Text>
            {measurements.length}
          </Text>
          <Text style={styles.patientBarItem}>
            <Text style={styles.patientBarLabel}>Período: </Text>
            {dateRange}
          </Text>
        </View>

        {/* ── Section 1: ISAK comparison table ───────────────────────────── */}
        <SectionTitle color={primaryColor}>EVOLUCIÓN ISAK</SectionTitle>

        {last5.length === 0 ? (
          <Text style={styles.noDataText}>Sin mediciones registradas</Text>
        ) : (
          <View>
            {/* Table header */}
            <TableRow
              cells={headerCells}
              widths={colWidths}
              isHeader
              primaryColor={primaryColor}
            />

            {/* Group: Básico */}
            <View style={styles.subGroupHeader}>
              <Text style={styles.subGroupText}>BÁSICO</Text>
            </View>

            {METRICS.filter((m) => m.group === 'basic').map((metric, idx) => {
              const cells = buildRow(metric.label, metric.fn)
              const delta = hasDelta ? cells[cells.length - 1] : null

              return (
                <View key={metric.label} style={{ flexDirection: 'row', backgroundColor: idx % 2 === 0 ? COLORS.white : COLORS.bg, paddingVertical: 4, paddingHorizontal: 6 }}>
                  {cells.map((cell, ci) => {
                    const isDeltaCol = hasDelta && ci === cells.length - 1
                    const dColor = isDeltaCol ? deltaColor(delta) : COLORS.text
                    return (
                      <Text
                        key={ci}
                        style={{
                          width: colWidths[ci],
                          fontSize: 8,
                          fontFamily: ci === 0 ? 'Helvetica-Bold' : 'Helvetica',
                          color: isDeltaCol ? dColor : COLORS.text,
                        }}
                      >
                        {cell ?? '—'}
                      </Text>
                    )
                  })}
                </View>
              )
            })}

            {/* Group: Composición corporal */}
            <View style={[styles.subGroupHeader, { marginTop: 2 }]}>
              <Text style={styles.subGroupText}>COMPOSICIÓN CORPORAL (KERR)</Text>
            </View>

            {METRICS.filter((m) => m.group === 'kerr').map((metric, idx) => {
              const cells = buildRow(metric.label, metric.fn)
              const delta = hasDelta ? cells[cells.length - 1] : null

              return (
                <View key={metric.label} style={{ flexDirection: 'row', backgroundColor: idx % 2 === 0 ? COLORS.white : COLORS.bg, paddingVertical: 4, paddingHorizontal: 6 }}>
                  {cells.map((cell, ci) => {
                    const isDeltaCol = hasDelta && ci === cells.length - 1
                    const dColor = isDeltaCol ? deltaColor(delta) : COLORS.text
                    return (
                      <Text
                        key={ci}
                        style={{
                          width: colWidths[ci],
                          fontSize: 8,
                          fontFamily: ci === 0 ? 'Helvetica-Bold' : 'Helvetica',
                          color: isDeltaCol ? dColor : COLORS.text,
                        }}
                      >
                        {cell ?? '—'}
                      </Text>
                    )
                  })}
                </View>
              )
            })}
          </View>
        )}

        {/* ── Section 2: Skinfolds ─────────────────────────────────────────── */}
        {hasAnySkinfold && (
          <View>
            <SectionTitle color={primaryColor}>PLIEGUES CUTÁNEOS (mm)</SectionTitle>

            <TableRow
              cells={headerCells}
              widths={skinfoldColWidths}
              isHeader
              primaryColor={primaryColor}
            />

            {(
              [
                { label: 'Triceps', fn: (m: MeasurementRecord) => m.triceps_skinfold },
                { label: 'Subescapular', fn: (m: MeasurementRecord) => m.subscapular_skinfold },
                { label: 'Abdominal', fn: (m: MeasurementRecord) => m.abdominal_skinfold },
                { label: 'Supraespinal', fn: (m: MeasurementRecord) => m.supraspinal_skinfold },
                { label: 'Suprailiaco', fn: (m: MeasurementRecord) => m.suprailiac_skinfold },
                { label: 'Muslo', fn: (m: MeasurementRecord) => m.thigh_skinfold },
                { label: 'Pantorrilla', fn: (m: MeasurementRecord) => m.calf_skinfold },
                { label: 'Σ6 pliegues', fn: (m: MeasurementRecord) => m.skinfold_sum_6 },
              ] as { label: string; fn: (m: MeasurementRecord) => string | null }[]
            ).map((row, idx) => {
              const cells = buildRow(row.label, row.fn)
              const delta = hasDelta ? cells[cells.length - 1] : null

              return (
                <View key={row.label} style={{ flexDirection: 'row', backgroundColor: idx % 2 === 0 ? COLORS.white : COLORS.bg, paddingVertical: 4, paddingHorizontal: 6 }}>
                  {cells.map((cell, ci) => {
                    const isDeltaCol = hasDelta && ci === cells.length - 1
                    const dColor = isDeltaCol ? deltaColor(delta) : COLORS.text
                    return (
                      <Text
                        key={ci}
                        style={{
                          width: skinfoldColWidths[ci],
                          fontSize: 8,
                          fontFamily: ci === 0 ? 'Helvetica-Bold' : 'Helvetica',
                          color: isDeltaCol ? dColor : COLORS.text,
                        }}
                      >
                        {cell ?? '—'}
                      </Text>
                    )
                  })}
                </View>
              )
            })}
          </View>
        )}

        {/* ── Section 3: Body composition (latest Kerr) ────────────────────── */}
        {latestWithKerr != null && (
          <View>
            <SectionTitle color={primaryColor}>
              COMPOSICIÓN CORPORAL (última medición)
            </SectionTitle>

            <CompositionBar
              label="Masa muscular"
              colorKey="muscle"
              kg={latestWithKerr.muscle_mass_isak_kg}
              pct={latestWithKerr.muscle_mass_isak_pct}
              isEven={false}
            />
            <CompositionBar
              label="Masa adiposa"
              colorKey="adipose"
              kg={latestWithKerr.adipose_mass_kg}
              pct={latestWithKerr.adipose_mass_pct}
              isEven={true}
            />
            <CompositionBar
              label="Masa ósea"
              colorKey="bone"
              kg={latestWithKerr.bone_mass_isak_kg}
              pct={latestWithKerr.bone_mass_isak_pct}
              isEven={false}
            />
            <CompositionBar
              label="Masa residual"
              colorKey="residual"
              kg={latestWithKerr.residual_mass_kg}
              pct={latestWithKerr.residual_mass_pct}
              isEven={true}
            />
            <CompositionBar
              label="Masa piel"
              colorKey="skin"
              kg={latestWithKerr.skin_mass_kg}
              pct={latestWithKerr.skin_mass_pct}
              isEven={false}
            />

            {/* Z-scores */}
            {(latestWithKerr.adipose_z_score != null || latestWithKerr.muscle_z_score != null) && (
              <View style={styles.zScoreRow}>
                {latestWithKerr.adipose_z_score != null && (
                  <View style={styles.zScoreBox}>
                    <Text style={styles.zScoreLabel}>Z-score adiposo</Text>
                    <Text style={styles.zScoreValue}>
                      {fmtNum(latestWithKerr.adipose_z_score, 2)}
                    </Text>
                  </View>
                )}
                {latestWithKerr.muscle_z_score != null && (
                  <View style={styles.zScoreBox}>
                    <Text style={styles.zScoreLabel}>Z-score muscular</Text>
                    <Text style={styles.zScoreValue}>
                      {fmtNum(latestWithKerr.muscle_z_score, 2)}
                    </Text>
                  </View>
                )}
                <Text style={{ fontSize: 7, color: COLORS.textMuted, alignSelf: 'center', marginLeft: 8 }}>
                  Referencia poblacional ARGOREF
                </Text>
              </View>
            )}
          </View>
        )}

        {/* ── Section 4: Circumferences ────────────────────────────────────── */}
        {hasCircumferences && lastM != null && (
          <View>
            <SectionTitle color={primaryColor}>CIRCUNFERENCIAS (cm)</SectionTitle>
            <View style={styles.circumferencesGrid}>
              <View style={styles.circumferenceCell}>
                <InfoRow label="Cintura" value={fmtNum(lastM.waist_circumference)} />
              </View>
              <View style={styles.circumferenceCell}>
                <InfoRow label="Cadera" value={fmtNum(lastM.hip_circumference)} />
              </View>
              <View style={styles.circumferenceCell}>
                <InfoRow label="Brazo" value={fmtNum(lastM.arm_circumference)} />
              </View>
              <View style={styles.circumferenceCell}>
                <InfoRow label="Muslo" value={fmtNum(lastM.thigh_circumference)} />
              </View>
              <View style={styles.circumferenceCell}>
                <InfoRow label="Pantorrilla" value={fmtNum(lastM.calf_circumference)} />
              </View>
            </View>
          </View>
        )}

        {/* ── Section 5: Evolution charts ──────────────────────────────────── */}
        {hasCharts && (
          <View>
            <SectionTitle color={primaryColor}>GRÁFICOS DE EVOLUCIÓN</SectionTitle>

            {weightChartData.length >= 2 && (
              <View style={styles.chartWrapper}>
                <PdfLineChart
                  data={weightChartData}
                  color={primaryColor}
                  seriesLabel="Peso (kg)"
                  width={460}
                  height={110}
                />
              </View>
            )}

            {fatPctData.length >= 2 && (
              <View style={styles.chartWrapper}>
                <PdfLineChart
                  data={fatPctData}
                  color={COMP_COLORS.adipose}
                  seriesLabel="% Adiposo"
                  width={460}
                  height={110}
                />
              </View>
            )}
          </View>
        )}

        <PdfFooter businessName={branding.businessName} />
      </Page>
    </Document>
  )
}
