import React from 'react'
import { Document, Page, View, Text, StyleSheet } from '@react-pdf/renderer'
import { PdfHeader, PdfDivider, PdfFooter, TableRow, fmtDate, fmtNum, Branding } from '../shared'
import { COLORS, PAGE } from '../theme'

// ─── Types ────────────────────────────────────────────────────────────────────

interface MealPlanDocumentProps {
  plan: {
    title: string
    description?: string | null
    total_calories?: number | null
    total_protein_g?: string | null
    total_carbs_g?: string | null
    total_fat_g?: string | null
    vct_kcal?: number | null
    notes?: string | null
    valid_from?: Date | null
    valid_until?: Date | null
  }
  slots: Array<{
    id: string
    name: string
    time_of_day?: string | null
    sort_order?: number
    notes?: string | null
  }>
  itemsBySlot: Record<
    string,
    Array<{
      food_name: string
      quantity?: string | null
      unit?: string | null
      calories?: string | null
      protein_g?: string | null
      carbs_g?: string | null
      fat_g?: string | null
      is_optional?: boolean
      alternatives?: string | null
      notes?: string | null
    }>
  >
  patientName: string
  branding: Branding
  distributions?: Array<{
    group_code: string
    meal_name: string
    exchange_count: string
  }>
  exchangeGroups?: Array<{
    code: string
    name: string
    carbs_g: string
    protein_g: string
    fat_g: string
    kcal: string
  }>
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function fmtTime(time: string | null | undefined): string {
  if (!time) return ''
  // PostgreSQL time format: "08:00:00" → "08:00"
  return time.slice(0, 5)
}

function sumNullable(values: (string | null | undefined)[]): string | null {
  let total = 0
  let hasValue = false
  for (const v of values) {
    if (v != null && v !== '') {
      const n = parseFloat(v)
      if (!isNaN(n)) {
        total += n
        hasValue = true
      }
    }
  }
  return hasValue ? total.toFixed(1) : null
}

// ─── Column widths — A4 (595pt) minus 2×40 padding = 515pt available ─────────

const COL_WIDTHS = [220, 80, 55, 45, 45, 45] // total: 490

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
  macrosRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 10,
    marginBottom: 10,
  },
  macroBox: {
    flex: 1,
    borderRadius: 4,
    paddingVertical: 8,
    paddingHorizontal: 10,
    backgroundColor: COLORS.bg,
    borderWidth: 0.5,
    borderColor: COLORS.border,
  },
  macroLabel: {
    fontSize: 7,
    color: COLORS.textSecondary,
    marginBottom: 2,
  },
  macroValue: {
    fontSize: 12,
    fontFamily: 'Helvetica-Bold',
    color: COLORS.text,
  },
  description: {
    fontSize: 8,
    color: COLORS.textSecondary,
    fontStyle: 'italic',
    marginBottom: 10,
  },
  slotHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: COLORS.primaryVeryLight,
    paddingVertical: 6,
    paddingHorizontal: 8,
    marginTop: 12,
    marginBottom: 0,
    borderRadius: 3,
  },
  slotName: {
    fontSize: 9,
    fontFamily: 'Helvetica-Bold',
    color: COLORS.primaryDark,
  },
  slotTime: {
    fontSize: 8,
    color: COLORS.primary,
  },
  slotNotes: {
    fontSize: 7,
    color: COLORS.textMuted,
    fontStyle: 'italic',
    marginTop: 3,
    marginBottom: 4,
    paddingHorizontal: 2,
  },
  optionalText: {
    color: COLORS.textMuted,
    fontSize: 7,
  },
  alternativesText: {
    fontSize: 7,
    color: COLORS.textMuted,
    fontStyle: 'italic',
    paddingLeft: 6,
    paddingVertical: 2,
    backgroundColor: COLORS.white,
  },
  subtotalsRow: {
    flexDirection: 'row',
    backgroundColor: COLORS.primaryVeryLight,
    paddingVertical: 4,
    paddingHorizontal: 6,
    borderTopWidth: 0.5,
    borderTopColor: COLORS.primaryLight,
  },
  subtotalCell: {
    fontSize: 7,
    fontFamily: 'Helvetica-Bold',
    color: COLORS.primaryDark,
  },
  notesBlock: {
    marginTop: 10,
    padding: 10,
    backgroundColor: COLORS.bg,
    borderRadius: 4,
    borderWidth: 0.5,
    borderColor: COLORS.border,
  },
  notesLabel: {
    fontSize: 7,
    fontFamily: 'Helvetica-Bold',
    color: COLORS.textSecondary,
    marginBottom: 4,
    letterSpacing: 0.6,
  },
  notesText: {
    fontSize: 8,
    color: COLORS.text,
    lineHeight: 1.5,
  },
  matrixSection: {
    marginTop: 12,
    marginBottom: 8,
  },
  matrixSectionTitle: {
    fontSize: 8,
    fontFamily: 'Helvetica-Bold',
    letterSpacing: 0.8,
    marginBottom: 6,
  },
  matrixHeaderRow: {
    flexDirection: 'row',
    paddingVertical: 4,
    paddingHorizontal: 4,
  },
  matrixHeaderCell: {
    fontSize: 7,
    fontFamily: 'Helvetica-Bold',
    color: COLORS.white,
    textAlign: 'center',
  },
  matrixHeaderCellFirst: {
    fontSize: 7,
    fontFamily: 'Helvetica-Bold',
    color: COLORS.white,
    textAlign: 'left',
  },
  matrixDataRow: {
    flexDirection: 'row',
    paddingVertical: 3,
    paddingHorizontal: 4,
    borderBottomWidth: 0.5,
    borderBottomColor: COLORS.border,
  },
  matrixDataRowAlt: {
    flexDirection: 'row',
    paddingVertical: 3,
    paddingHorizontal: 4,
    backgroundColor: COLORS.bg,
    borderBottomWidth: 0.5,
    borderBottomColor: COLORS.border,
  },
  matrixCell: {
    fontSize: 7,
    color: COLORS.text,
    textAlign: 'center',
  },
  matrixCellFirst: {
    fontSize: 7,
    color: COLORS.text,
    textAlign: 'left',
  },
  matrixFooterRow: {
    flexDirection: 'row',
    paddingVertical: 4,
    paddingHorizontal: 4,
    backgroundColor: COLORS.primaryVeryLight,
    borderTopWidth: 0.5,
    borderTopColor: COLORS.primaryLight,
  },
  matrixFooterCell: {
    fontSize: 7,
    fontFamily: 'Helvetica-Bold',
    color: COLORS.primaryDark,
    textAlign: 'center',
  },
  matrixFooterCellFirst: {
    fontSize: 7,
    fontFamily: 'Helvetica-Bold',
    color: COLORS.primaryDark,
    textAlign: 'left',
  },
  matrixVct: {
    fontSize: 7,
    color: COLORS.textSecondary,
    fontStyle: 'italic',
    marginTop: 4,
  },
})

// ─── Exchange matrix column widths ───────────────────────────────────────────

function buildMatrixColWidths(mealCount: number): {
  groupCol: number
  mealCol: number
  icsCol: number
  hcCol: number
  prCol: number
  grCol: number
  kcalCol: number
} {
  // A4 = 515pt available
  const groupCol = 130
  const icsCol = 40
  const hcCol = 38
  const prCol = 38
  const grCol = 38
  const kcalCol = 48
  const fixedCols = groupCol + icsCol + hcCol + prCol + grCol + kcalCol
  const remaining = 515 - fixedCols
  const mealCol = mealCount > 0 ? Math.floor(remaining / mealCount) : 40
  return { groupCol, mealCol, icsCol, hcCol, prCol, grCol, kcalCol }
}

// ─── Document ─────────────────────────────────────────────────────────────────

export function MealPlanDocument({
  plan,
  slots,
  itemsBySlot,
  patientName,
  branding,
  distributions,
  exchangeGroups: exchangeGroupsProp,
}: MealPlanDocumentProps) {
  const primaryColor = branding.primaryColor

  const validUntilText = plan.valid_until ? fmtDate(plan.valid_until) : 'vigente'
  const subtitle = `${patientName} · ${fmtDate(plan.valid_from)} – ${validUntilText}`

  // Sort slots by sort_order
  const sortedSlots = [...slots].sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0))

  const tableHeaderCells = ['Alimento', 'Cantidad', 'Cal', 'P (g)', 'HC (g)', 'G (g)']

  // ─── Exchange distribution matrix data ──────────────────────────────────────

  const showMatrix =
    distributions != null &&
    distributions.length > 0 &&
    exchangeGroupsProp != null &&
    exchangeGroupsProp.length > 0

  // Unique meal names in insertion order
  const mealNames: string[] = []
  if (showMatrix && distributions) {
    for (const d of distributions) {
      if (!mealNames.includes(d.meal_name)) mealNames.push(d.meal_name)
    }
  }

  // Filter exchange groups to only those appearing in distributions
  const activeGroupCodes = new Set(distributions?.map((d) => d.group_code) ?? [])
  const activeGroups = (exchangeGroupsProp ?? []).filter((g) => activeGroupCodes.has(g.code))

  // Build lookup: group_code -> meal_name -> exchange_count
  const distMap: Record<string, Record<string, number>> = {}
  if (distributions) {
    for (const d of distributions) {
      if (!distMap[d.group_code]) distMap[d.group_code] = {}
      distMap[d.group_code][d.meal_name] = parseFloat(d.exchange_count) || 0
    }
  }

  const matrixCols = buildMatrixColWidths(mealNames.length)

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        {/* Header */}
        <PdfHeader branding={branding} title="Plan Alimentario" subtitle={subtitle} />

        <PdfDivider />

        {/* Macros summary */}
        <View style={styles.macrosRow}>
          <View style={styles.macroBox}>
            <Text style={styles.macroLabel}>Calorías</Text>
            <Text style={[styles.macroValue, { color: primaryColor }]}>
              {plan.total_calories != null ? `${plan.total_calories}` : '—'} kcal
            </Text>
          </View>
          <View style={styles.macroBox}>
            <Text style={styles.macroLabel}>Proteínas</Text>
            <Text style={styles.macroValue}>{fmtNum(plan.total_protein_g)} g</Text>
          </View>
          <View style={styles.macroBox}>
            <Text style={styles.macroLabel}>Hidratos</Text>
            <Text style={styles.macroValue}>{fmtNum(plan.total_carbs_g)} g</Text>
          </View>
          <View style={styles.macroBox}>
            <Text style={styles.macroLabel}>Grasas</Text>
            <Text style={styles.macroValue}>{fmtNum(plan.total_fat_g)} g</Text>
          </View>
        </View>

        {/* Description */}
        {plan.description ? (
          <Text style={styles.description}>{plan.description}</Text>
        ) : null}

        {/* Exchange distribution matrix */}
        {showMatrix ? (
          <View style={styles.matrixSection}>
            <Text style={[styles.matrixSectionTitle, { color: primaryColor }]}>
              DISTRIBUCIÓN DE INTERCAMBIOS
            </Text>

            {/* Header row */}
            <View style={[styles.matrixHeaderRow, { backgroundColor: primaryColor }]}>
              <Text style={[styles.matrixHeaderCellFirst, { width: matrixCols.groupCol }]}>
                Grupo
              </Text>
              {mealNames.map((meal) => (
                <Text
                  key={meal}
                  style={[styles.matrixHeaderCell, { width: matrixCols.mealCol }]}
                >
                  {meal}
                </Text>
              ))}
              <Text style={[styles.matrixHeaderCell, { width: matrixCols.icsCol }]}>ICs</Text>
              <Text style={[styles.matrixHeaderCell, { width: matrixCols.hcCol }]}>HC(g)</Text>
              <Text style={[styles.matrixHeaderCell, { width: matrixCols.prCol }]}>PR(g)</Text>
              <Text style={[styles.matrixHeaderCell, { width: matrixCols.grCol }]}>GR(g)</Text>
              <Text style={[styles.matrixHeaderCell, { width: matrixCols.kcalCol }]}>kcal</Text>
            </View>

            {/* Data rows */}
            {activeGroups.map((group, rowIdx) => {
              const mealCounts = mealNames.map(
                (meal) => distMap[group.code]?.[meal] ?? 0
              )
              const totalICs = mealCounts.reduce((s, v) => s + v, 0)
              const hcPerIc = parseFloat(group.carbs_g) || 0
              const prPerIc = parseFloat(group.protein_g) || 0
              const grPerIc = parseFloat(group.fat_g) || 0
              const kcalPerIc = parseFloat(group.kcal) || 0
              const totalHc = totalICs * hcPerIc
              const totalPr = totalICs * prPerIc
              const totalGr = totalICs * grPerIc
              const totalKcal = totalICs * kcalPerIc

              const rowStyle = rowIdx % 2 === 1 ? styles.matrixDataRowAlt : styles.matrixDataRow

              return (
                <View key={group.code} style={rowStyle}>
                  <Text style={[styles.matrixCellFirst, { width: matrixCols.groupCol }]}>
                    {group.name}
                  </Text>
                  {mealCounts.map((count, i) => (
                    <Text
                      key={mealNames[i]}
                      style={[styles.matrixCell, { width: matrixCols.mealCol }]}
                    >
                      {count > 0 ? count.toFixed(1) : '—'}
                    </Text>
                  ))}
                  <Text style={[styles.matrixCell, { width: matrixCols.icsCol }]}>
                    {totalICs.toFixed(1)}
                  </Text>
                  <Text style={[styles.matrixCell, { width: matrixCols.hcCol }]}>
                    {totalHc.toFixed(1)}
                  </Text>
                  <Text style={[styles.matrixCell, { width: matrixCols.prCol }]}>
                    {totalPr.toFixed(1)}
                  </Text>
                  <Text style={[styles.matrixCell, { width: matrixCols.grCol }]}>
                    {totalGr.toFixed(1)}
                  </Text>
                  <Text style={[styles.matrixCell, { width: matrixCols.kcalCol }]}>
                    {totalKcal.toFixed(0)}
                  </Text>
                </View>
              )
            })}

            {/* Footer row: kcal per meal + grand totals */}
            {(() => {
              // Per-meal kcal sums across all groups
              const mealKcals = mealNames.map((meal) =>
                activeGroups.reduce((sum, group) => {
                  const count = distMap[group.code]?.[meal] ?? 0
                  return sum + count * (parseFloat(group.kcal) || 0)
                }, 0)
              )
              // Grand totals
              const grandHc = activeGroups.reduce((sum, group) => {
                const totalICs = mealNames.reduce(
                  (s, meal) => s + (distMap[group.code]?.[meal] ?? 0),
                  0
                )
                return sum + totalICs * (parseFloat(group.carbs_g) || 0)
              }, 0)
              const grandPr = activeGroups.reduce((sum, group) => {
                const totalICs = mealNames.reduce(
                  (s, meal) => s + (distMap[group.code]?.[meal] ?? 0),
                  0
                )
                return sum + totalICs * (parseFloat(group.protein_g) || 0)
              }, 0)
              const grandGr = activeGroups.reduce((sum, group) => {
                const totalICs = mealNames.reduce(
                  (s, meal) => s + (distMap[group.code]?.[meal] ?? 0),
                  0
                )
                return sum + totalICs * (parseFloat(group.fat_g) || 0)
              }, 0)
              const grandKcal = activeGroups.reduce((sum, group) => {
                const totalICs = mealNames.reduce(
                  (s, meal) => s + (distMap[group.code]?.[meal] ?? 0),
                  0
                )
                return sum + totalICs * (parseFloat(group.kcal) || 0)
              }, 0)

              return (
                <View style={styles.matrixFooterRow}>
                  <Text style={[styles.matrixFooterCellFirst, { width: matrixCols.groupCol }]}>
                    kcal comida
                  </Text>
                  {mealKcals.map((kcal, i) => (
                    <Text
                      key={mealNames[i]}
                      style={[styles.matrixFooterCell, { width: matrixCols.mealCol }]}
                    >
                      {kcal.toFixed(0)}
                    </Text>
                  ))}
                  {/* blank ICs column */}
                  <Text style={[styles.matrixFooterCell, { width: matrixCols.icsCol }]} />
                  <Text style={[styles.matrixFooterCell, { width: matrixCols.hcCol }]}>
                    {grandHc.toFixed(1)}
                  </Text>
                  <Text style={[styles.matrixFooterCell, { width: matrixCols.prCol }]}>
                    {grandPr.toFixed(1)}
                  </Text>
                  <Text style={[styles.matrixFooterCell, { width: matrixCols.grCol }]}>
                    {grandGr.toFixed(1)}
                  </Text>
                  <Text style={[styles.matrixFooterCell, { width: matrixCols.kcalCol }]}>
                    {grandKcal.toFixed(0)}
                  </Text>
                </View>
              )
            })()}

            {/* VCT note */}
            {(plan.vct_kcal != null || plan.total_calories != null) ? (
              <Text style={styles.matrixVct}>
                VCT calculado:{' '}
                {plan.vct_kcal != null ? plan.vct_kcal : plan.total_calories} kcal
              </Text>
            ) : null}
          </View>
        ) : null}

        {/* Slots */}
        {sortedSlots.map((slot) => {
          const items = itemsBySlot[slot.id] ?? []
          const timeStr = fmtTime(slot.time_of_day)

          // Compute subtotals
          const subCal = sumNullable(items.map((i) => i.calories))
          const subPro = sumNullable(items.map((i) => i.protein_g))
          const subHc = sumNullable(items.map((i) => i.carbs_g))
          const subFat = sumNullable(items.map((i) => i.fat_g))

          return (
            <View key={slot.id}>
              {/* Slot header */}
              <View style={styles.slotHeader}>
                <Text style={[styles.slotName, { color: primaryColor }]}>{slot.name}</Text>
                {timeStr ? (
                  <Text style={styles.slotTime}>{timeStr}</Text>
                ) : null}
              </View>

              {/* Food table header */}
              <TableRow
                cells={tableHeaderCells}
                widths={COL_WIDTHS}
                isHeader
                primaryColor={primaryColor}
              />

              {/* Food rows */}
              {items.map((item, idx) => {
                const foodLabel = item.is_optional
                  ? `${item.food_name} (opcional)`
                  : item.food_name
                const quantityLabel =
                  item.quantity && item.unit
                    ? `${item.quantity} ${item.unit}`
                    : item.quantity ?? ''

                return (
                  <View key={idx}>
                    <TableRow
                      cells={[
                        foodLabel,
                        quantityLabel,
                        item.calories != null ? fmtNum(item.calories, 0) : '—',
                        item.protein_g != null ? fmtNum(item.protein_g, 1) : '—',
                        item.carbs_g != null ? fmtNum(item.carbs_g, 1) : '—',
                        item.fat_g != null ? fmtNum(item.fat_g, 1) : '—',
                      ]}
                      widths={COL_WIDTHS}
                      isEven={idx % 2 === 1}
                    />
                    {item.alternatives ? (
                      <Text style={styles.alternativesText}>
                        Alt: {item.alternatives}
                      </Text>
                    ) : null}
                  </View>
                )
              })}

              {/* Subtotals row */}
              {(subCal ?? subPro ?? subHc ?? subFat) ? (
                <View style={styles.subtotalsRow}>
                  <Text style={[styles.subtotalCell, { width: COL_WIDTHS[0] }]}>
                    Subtotal
                  </Text>
                  <Text style={[styles.subtotalCell, { width: COL_WIDTHS[1] }]} />
                  <Text style={[styles.subtotalCell, { width: COL_WIDTHS[2] }]}>
                    {subCal ?? '—'}
                  </Text>
                  <Text style={[styles.subtotalCell, { width: COL_WIDTHS[3] }]}>
                    {subPro ?? '—'}
                  </Text>
                  <Text style={[styles.subtotalCell, { width: COL_WIDTHS[4] }]}>
                    {subHc ?? '—'}
                  </Text>
                  <Text style={[styles.subtotalCell, { width: COL_WIDTHS[5] }]}>
                    {subFat ?? '—'}
                  </Text>
                </View>
              ) : null}

              {/* Slot notes */}
              {slot.notes ? (
                <Text style={styles.slotNotes}>{slot.notes}</Text>
              ) : null}
            </View>
          )
        })}

        <PdfDivider marginVertical={14} />

        {/* Plan notes */}
        {plan.notes ? (
          <View style={styles.notesBlock}>
            <Text style={styles.notesLabel}>NOTAS DEL PLAN</Text>
            <Text style={styles.notesText}>{plan.notes}</Text>
          </View>
        ) : null}

        <PdfFooter businessName={branding.businessName} />
      </Page>
    </Document>
  )
}
