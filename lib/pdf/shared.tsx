import React from 'react'
import {
  View,
  Text,
  Image,
  StyleSheet,
  Svg,
  Line as SvgLine,
  Circle,
  Path,
  Text as SvgTextBase,
} from '@react-pdf/renderer'

// react-pdf v4 SVG Text props are incompletely typed — cast to allow fontSize/fill/textAnchor
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const SvgText = SvgTextBase as any
import { COLORS, PAGE } from './theme'

// ── Branding ────────────────────────────────────────────────────────────────

export interface Branding {
  businessName: string
  logoUrl?: string | null
  primaryColor: string
}

// ── Header ───────────────────────────────────────────────────────────────────

const hStyles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  logoRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  logoBox: {
    width: 28,
    height: 28,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoInitial: { color: '#fff', fontSize: 13, fontFamily: 'Helvetica-Bold' },
  logoImage: { width: 28, height: 28, borderRadius: 6 },
  bizName: { fontSize: 10, fontFamily: 'Helvetica-Bold', color: COLORS.text },
  titleBlock: { alignItems: 'flex-end' },
  docTitle: { fontSize: 16, fontFamily: 'Helvetica-Bold' },
  docSubtitle: { fontSize: 8, color: COLORS.textSecondary, marginTop: 2 },
})

export function PdfHeader({
  branding,
  title,
  subtitle,
}: {
  branding: Branding
  title: string
  subtitle?: string
}) {
  const primary = branding.primaryColor
  return (
    <View style={hStyles.header}>
      <View style={hStyles.logoRow}>
        {branding.logoUrl ? (
          <Image src={branding.logoUrl} style={hStyles.logoImage} />
        ) : (
          <View style={[hStyles.logoBox, { backgroundColor: primary }]}>
            <Text style={hStyles.logoInitial}>
              {branding.businessName.charAt(0).toUpperCase()}
            </Text>
          </View>
        )}
        <Text style={hStyles.bizName}>{branding.businessName}</Text>
      </View>
      <View style={hStyles.titleBlock}>
        <Text style={[hStyles.docTitle, { color: primary }]}>{title}</Text>
        {subtitle && <Text style={hStyles.docSubtitle}>{subtitle}</Text>}
      </View>
    </View>
  )
}

// ── Divider ──────────────────────────────────────────────────────────────────

export function PdfDivider({ color, marginVertical = 10 }: { color?: string; marginVertical?: number }) {
  return (
    <View
      style={{
        borderBottomWidth: 0.5,
        borderBottomColor: color ?? COLORS.border,
        marginVertical,
      }}
    />
  )
}

// ── Section title ─────────────────────────────────────────────────────────────

export function SectionTitle({ children, color }: { children: string; color?: string }) {
  return (
    <Text
      style={{
        fontSize: 8,
        fontFamily: 'Helvetica-Bold',
        color: color ?? COLORS.primary,
        letterSpacing: 0.8,
        marginBottom: 6,
        marginTop: 14,
      }}
    >
      {children.toUpperCase()}
    </Text>
  )
}

// ── Info row (label: value) ───────────────────────────────────────────────────

export function InfoRow({ label, value }: { label: string; value?: string | null }) {
  return (
    <View style={{ flexDirection: 'row', marginBottom: 4 }}>
      <Text style={{ fontSize: 8, color: COLORS.textSecondary, width: 120 }}>{label}</Text>
      <Text style={{ fontSize: 8, color: COLORS.text, flex: 1 }}>{value ?? '—'}</Text>
    </View>
  )
}

// ── Table helpers ─────────────────────────────────────────────────────────────

export function TableRow({
  cells,
  widths,
  isHeader = false,
  isEven = false,
  primaryColor,
}: {
  cells: (string | null | undefined)[]
  widths: number[]
  isHeader?: boolean
  isEven?: boolean
  primaryColor?: string
}) {
  const bg = isHeader
    ? (primaryColor ?? COLORS.primary)
    : isEven
    ? COLORS.bg
    : COLORS.white

  return (
    <View
      style={{
        flexDirection: 'row',
        backgroundColor: bg,
        paddingVertical: isHeader ? 5 : 4,
        paddingHorizontal: 6,
      }}
    >
      {cells.map((cell, i) => (
        <Text
          key={i}
          style={{
            width: widths[i],
            fontSize: isHeader ? 7 : 8,
            fontFamily: isHeader ? 'Helvetica-Bold' : 'Helvetica',
            color: isHeader ? '#fff' : COLORS.text,
          }}
        >
          {cell ?? '—'}
        </Text>
      ))}
    </View>
  )
}

// ── Footer (fixed, renders on every page) ─────────────────────────────────────

export function PdfFooter({ businessName }: { businessName: string }) {
  return (
    <View
      fixed
      style={{
        position: 'absolute',
        bottom: PAGE.padding - 20,
        left: PAGE.padding,
        right: PAGE.padding,
        flexDirection: 'row',
        justifyContent: 'space-between',
        borderTopWidth: 0.5,
        borderTopColor: COLORS.borderLight,
        paddingTop: 5,
      }}
    >
      <Text style={{ fontSize: 7, color: COLORS.textMuted }}>{businessName}</Text>
      <Text
        style={{ fontSize: 7, color: COLORS.textMuted }}
        render={({ pageNumber, totalPages }) => `Página ${pageNumber} de ${totalPages}`}
      />
    </View>
  )
}

// ── Line chart ────────────────────────────────────────────────────────────────

interface ChartPoint {
  label: string
  value: number
}

export function PdfLineChart({
  data,
  width = 460,
  height = 110,
  color = COLORS.primary,
  seriesLabel,
}: {
  data: ChartPoint[]
  width?: number
  height?: number
  color?: string
  seriesLabel?: string
}) {
  if (data.length < 2) return null

  const pad = { top: 14, right: 10, bottom: 26, left: 38 }
  const w = width - pad.left - pad.right
  const h = height - pad.top - pad.bottom

  const values = data.map((d) => d.value)
  const minV = Math.min(...values)
  const maxV = Math.max(...values)
  const rangeV = maxV - minV || 1
  const paddedMin = minV - rangeV * 0.08
  const paddedMax = maxV + rangeV * 0.08
  const paddedRange = paddedMax - paddedMin

  const scaleX = (i: number) => pad.left + (i / (data.length - 1)) * w
  const scaleY = (v: number) => pad.top + h - ((v - paddedMin) / paddedRange) * h

  const pathD = data
    .map((d, i) => `${i === 0 ? 'M' : 'L'} ${scaleX(i)} ${scaleY(d.value)}`)
    .join(' ')

  const yTicks = [minV, (minV + maxV) / 2, maxV]

  const xLabels: Array<{ i: number; label: string }> = [
    { i: 0, label: data[0].label },
    { i: data.length - 1, label: data[data.length - 1].label },
  ]
  if (data.length > 4) {
    xLabels.splice(1, 0, { i: Math.floor((data.length - 1) / 2), label: data[Math.floor((data.length - 1) / 2)].label })
  }

  return (
    <Svg width={width} height={height}>
      {/* Grid */}
      {yTicks.map((v, i) => (
        <SvgLine
          key={i}
          x1={pad.left}
          y1={scaleY(v)}
          x2={pad.left + w}
          y2={scaleY(v)}
          stroke={COLORS.borderLight}
          strokeWidth={0.5}
        />
      ))}
      {/* Axes */}
      <SvgLine
        x1={pad.left}
        y1={pad.top}
        x2={pad.left}
        y2={pad.top + h}
        stroke={COLORS.border}
        strokeWidth={0.5}
      />
      <SvgLine
        x1={pad.left}
        y1={pad.top + h}
        x2={pad.left + w}
        y2={pad.top + h}
        stroke={COLORS.border}
        strokeWidth={0.5}
      />
      {/* Y labels */}
      {yTicks.map((v, i) => (
        <SvgText
          key={i}
          x={pad.left - 4}
          y={scaleY(v) + 3}
          fontSize={7}
          fill={COLORS.textMuted}
          textAnchor="end"
        >
          {v.toFixed(1)}
        </SvgText>
      ))}
      {/* X labels */}
      {xLabels.map(({ i, label }) => (
        <SvgText
          key={i}
          x={scaleX(i)}
          y={pad.top + h + 12}
          fontSize={7}
          fill={COLORS.textMuted}
          textAnchor="middle"
        >
          {label}
        </SvgText>
      ))}
      {/* Series label */}
      {seriesLabel && (
        <SvgText x={pad.left} y={pad.top - 4} fontSize={7} fill={COLORS.textSecondary}>
          {seriesLabel}
        </SvgText>
      )}
      {/* Line */}
      <Path d={pathD} stroke={color} strokeWidth={1.5} fill="none" />
      {/* Dots */}
      {data.map((d, i) => (
        <Circle key={i} cx={scaleX(i)} cy={scaleY(d.value)} r={2.5} fill={color} />
      ))}
    </Svg>
  )
}

// ── Date helpers ──────────────────────────────────────────────────────────────

export function fmtDate(date: Date | string | null | undefined): string {
  if (!date) return '—'
  const d = typeof date === 'string' ? new Date(date) : date
  return d.toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit', year: 'numeric' })
}

export function fmtNum(val: string | number | null | undefined, decimals = 1): string {
  if (val == null || val === '') return '—'
  const n = typeof val === 'string' ? parseFloat(val) : val
  if (isNaN(n)) return '—'
  return n.toFixed(decimals)
}

export function calcAge(dob: Date | string | null | undefined): string {
  if (!dob) return '—'
  const d = typeof dob === 'string' ? new Date(dob) : dob
  const today = new Date()
  let age = today.getFullYear() - d.getFullYear()
  const m = today.getMonth() - d.getMonth()
  if (m < 0 || (m === 0 && today.getDate() < d.getDate())) age--
  return `${age} años`
}

export const SEX_LABEL: Record<string, string> = {
  male: 'Masculino',
  female: 'Femenino',
  other: 'Otro',
}
