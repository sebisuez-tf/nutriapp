'use client'

import { useState, useMemo, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { createQuantitativePlanAction } from '@/lib/actions/quantitative-plans'
import { ArrowLeft, Plus, X } from 'lucide-react'
import Link from 'next/link'

type ExchangeGroup = {
  code: string
  name: string
  display_order: number
  carbs_g: number
  protein_g: number
  fat_g: number
  kcal: number
}

type Props = {
  patientId: string
  patientName: string
  exchangeGroups: ExchangeGroup[]
  initialWeight: number | null
  initialHeight: number | null
  initialAge: number | null
  initialSex: 'male' | 'female'
}

const ACTIVITY_FACTORS = [
  { label: 'Sedentario', value: 1.2 },
  { label: 'Ligeramente activo', value: 1.375 },
  { label: 'Moderadamente activo', value: 1.55 },
  { label: 'Muy activo', value: 1.725 },
  { label: 'Extremadamente activo', value: 1.9 },
]

const DEFAULT_MEALS = ['Desayuno', 'Almuerzo', 'Merienda', 'Cena']

function calcMB(sex: 'male' | 'female', weight: number, height: number, age: number): number {
  if (sex === 'male') {
    return 66.5 + 13.75 * weight + 5.003 * height - 6.775 * age
  }
  return 655.1 + 9.563 * weight + 1.85 * height - 4.676 * age
}

export function QuantitativePlanEditor({
  patientId,
  patientName,
  exchangeGroups,
  initialWeight,
  initialHeight,
  initialAge,
  initialSex,
}: Props) {
  const router = useRouter()

  // ── Energetic section ────────────────────────────────────────────────────────
  const [weight, setWeight] = useState<string>(initialWeight?.toFixed(1) ?? '')
  const [height, setHeight] = useState<string>(initialHeight?.toFixed(1) ?? '')
  const [age, setAge] = useState<string>(initialAge?.toString() ?? '')
  const [sex, setSex] = useState<'male' | 'female'>(initialSex)
  const [activityFactor, setActivityFactor] = useState<number>(1.55)
  const [vctOverride, setVctOverride] = useState<string>('')

  // ── Macro prescription ───────────────────────────────────────────────────────
  const [hcPerKg, setHcPerKg] = useState<string>('3.0')
  const [prPerKg, setPrPerKg] = useState<string>('1.2')

  // ── Distribution matrix ──────────────────────────────────────────────────────
  const [meals, setMeals] = useState<string[]>(DEFAULT_MEALS)
  const [newMealName, setNewMealName] = useState<string>('')
  const [matrix, setMatrix] = useState<Record<string, Record<string, number>>>({})

  // ── Plan metadata ─────────────────────────────────────────────────────────────
  const [planTitle, setPlanTitle] = useState<string>('')
  const [validFrom, setValidFrom] = useState<string>('')
  const [saving, setSaving] = useState<boolean>(false)

  // ── Derived calculations ─────────────────────────────────────────────────────
  const weightNum = parseFloat(weight)
  const heightNum = parseFloat(height)
  const ageNum = parseInt(age, 10)

  const mb = useMemo(() => {
    if (!isNaN(weightNum) && !isNaN(heightNum) && !isNaN(ageNum) && weightNum > 0 && heightNum > 0 && ageNum > 0) {
      return Math.round(calcMB(sex, weightNum, heightNum, ageNum))
    }
    return null
  }, [sex, weightNum, heightNum, ageNum])

  const defaultVct = mb !== null ? Math.round(mb * activityFactor) : null

  const vct = useMemo(() => {
    const overrideNum = parseFloat(vctOverride)
    if (!isNaN(overrideNum) && overrideNum > 0) return overrideNum
    return defaultVct
  }, [vctOverride, defaultVct])

  const hcPerKgNum = parseFloat(hcPerKg)
  const prPerKgNum = parseFloat(prPerKg)

  const hcTarget = useMemo(() => {
    if (!isNaN(hcPerKgNum) && !isNaN(weightNum) && weightNum > 0) return hcPerKgNum * weightNum
    return null
  }, [hcPerKgNum, weightNum])

  const prTarget = useMemo(() => {
    if (!isNaN(prPerKgNum) && !isNaN(weightNum) && weightNum > 0) return prPerKgNum * weightNum
    return null
  }, [prPerKgNum, weightNum])

  const grTarget = useMemo(() => {
    if (vct !== null && hcTarget !== null && prTarget !== null) {
      return (vct - hcTarget * 4 - prTarget * 4) / 9
    }
    return null
  }, [vct, hcTarget, prTarget])

  const grPct = useMemo(() => {
    if (grTarget !== null && vct !== null && vct > 0) {
      return (grTarget * 9 / vct) * 100
    }
    return null
  }, [grTarget, vct])

  // ── Matrix totals ─────────────────────────────────────────────────────────────
  const groupTotals = useMemo(() => {
    const totals: Record<string, { ic: number; hc: number; pr: number; gr: number; kcal: number }> = {}
    for (const group of exchangeGroups) {
      let ic = 0
      for (const meal of meals) {
        ic += matrix[group.code]?.[meal] ?? 0
      }
      totals[group.code] = {
        ic,
        hc: ic * group.carbs_g,
        pr: ic * group.protein_g,
        gr: ic * group.fat_g,
        kcal: ic * group.kcal,
      }
    }
    return totals
  }, [exchangeGroups, meals, matrix])

  const mealKcalTotals = useMemo(() => {
    const totals: Record<string, number> = {}
    for (const meal of meals) {
      let kcal = 0
      for (const group of exchangeGroups) {
        const ic = matrix[group.code]?.[meal] ?? 0
        kcal += ic * group.kcal
      }
      totals[meal] = kcal
    }
    return totals
  }, [exchangeGroups, meals, matrix])

  const grandTotals = useMemo(() => {
    let hc = 0, pr = 0, gr = 0, kcal = 0
    for (const t of Object.values(groupTotals)) {
      hc += t.hc
      pr += t.pr
      gr += t.gr
      kcal += t.kcal
    }
    return { hc, pr, gr, kcal }
  }, [groupTotals])

  // ── Validation badges ─────────────────────────────────────────────────────────
  const validation = useMemo(() => {
    const checks = {
      hc: hcTarget !== null ? Math.abs(grandTotals.hc - hcTarget) <= 6 : null,
      pr: prTarget !== null ? Math.abs(grandTotals.pr - prTarget) <= 4 : null,
      gr: grTarget !== null ? Math.abs(grandTotals.gr - grTarget) <= 3 : null,
      kcal: vct !== null ? Math.abs(grandTotals.kcal - vct) <= 30 : null,
    }
    const allPass = Object.values(checks).every((v) => v === true)
    const anyFail = Object.values(checks).some((v) => v === false)
    return { checks, allPass, anyFail }
  }, [grandTotals, hcTarget, prTarget, grTarget, vct])

  // ── Matrix cell update ────────────────────────────────────────────────────────
  const handleCellChange = useCallback((groupCode: string, meal: string, value: string) => {
    const num = parseFloat(value)
    setMatrix((prev) => ({
      ...prev,
      [groupCode]: {
        ...(prev[groupCode] ?? {}),
        [meal]: isNaN(num) ? 0 : Math.max(0, Math.min(20, num)),
      },
    }))
  }, [])

  const addMeal = () => {
    const name = newMealName.trim()
    if (!name || meals.includes(name)) return
    setMeals((prev) => [...prev, name])
    setNewMealName('')
  }

  const removeMeal = (meal: string) => {
    setMeals((prev) => prev.filter((m) => m !== meal))
    setMatrix((prev) => {
      const next = { ...prev }
      for (const code of Object.keys(next)) {
        const group = { ...next[code] }
        delete group[meal]
        next[code] = group
      }
      return next
    })
  }

  // ── Save handler ──────────────────────────────────────────────────────────────
  const handleSave = async () => {
    if (!planTitle.trim()) {
      toast.error('El título del plan es requerido')
      return
    }

    const distributions: { group_code: string; meal_name: string; exchange_count: number; sort_order: number }[] = []
    let sortOrder = 0
    for (const group of exchangeGroups) {
      for (const meal of meals) {
        const count = matrix[group.code]?.[meal] ?? 0
        if (count > 0) {
          distributions.push({
            group_code: group.code,
            meal_name: meal,
            exchange_count: count,
            sort_order: sortOrder++,
          })
        }
      }
    }

    const fd = new FormData()
    fd.set('title', planTitle.trim())
    fd.set('weight_kg', weight)
    fd.set('age', age)
    fd.set('sex', sex)
    fd.set('height_cm', height)
    fd.set('mb_kcal', mb?.toString() ?? '')
    fd.set('vct_kcal', vct?.toString() ?? '')
    fd.set('activity_factor', activityFactor.toString())
    fd.set('hc_g_per_kg', hcPerKg)
    fd.set('pr_g_per_kg', prPerKg)
    fd.set('total_protein_g', grandTotals.pr.toFixed(2))
    fd.set('total_carbs_g', grandTotals.hc.toFixed(2))
    fd.set('total_fat_g', grandTotals.gr.toFixed(2))
    fd.set('total_calories', Math.round(grandTotals.kcal).toString())
    if (validFrom) fd.set('valid_from', validFrom)
    fd.set('distributions', JSON.stringify(distributions))

    setSaving(true)
    try {
      const result = await createQuantitativePlanAction(patientId, fd)
      if (result.success) {
        toast.success('Plan cuantitativo creado correctamente')
        router.push('/nutritionist/patients/' + patientId)
      } else {
        toast.error(result.error ?? 'Error al guardar el plan')
      }
    } finally {
      setSaving(false)
    }
  }

  const sortedGroups = [...exchangeGroups].sort((a, b) => a.display_order - b.display_order)

  return (
    <div className="space-y-6 pb-10">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Link href={`/nutritionist/patients/${patientId}`}>
          <Button variant="ghost" size="sm">
            <ArrowLeft className="mr-1 h-4 w-4" />
            Volver
          </Button>
        </Link>
        <div>
          <h1 className="text-xl font-semibold text-gray-900">Nuevo Plan Cuantitativo</h1>
          <p className="text-base text-gray-500">{patientName}</p>
        </div>
      </div>

      <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
        {/* ── Left panel ──────────────────────────────────────────────────── */}
        <div className="flex w-full flex-col gap-5 lg:w-72 lg:shrink-0">
          {/* Section 1: Caloric calculation */}
          <div className="rounded-lg border border-gray-200 bg-white p-5 shadow-sm">
            <h2 className="mb-4 text-base font-semibold text-gray-700 uppercase tracking-wide">
              Cálculo Energético
            </h2>
            <div className="space-y-3">
              <div>
                <Label className="text-sm text-gray-600">Peso actual (kg)</Label>
                <Input
                  type="number"
                  step="0.1"
                  min="1"
                  value={weight}
                  onChange={(e) => setWeight(e.target.value)}
                  placeholder="ej. 65.0"
                  className="mt-1 h-8 text-base"
                />
              </div>
              <div>
                <Label className="text-sm text-gray-600">Talla (cm)</Label>
                <Input
                  type="number"
                  step="0.1"
                  min="1"
                  value={height}
                  onChange={(e) => setHeight(e.target.value)}
                  placeholder="ej. 165.0"
                  className="mt-1 h-8 text-base"
                />
              </div>
              <div>
                <Label className="text-sm text-gray-600">Edad (años)</Label>
                <Input
                  type="number"
                  step="1"
                  min="1"
                  value={age}
                  onChange={(e) => setAge(e.target.value)}
                  placeholder="ej. 30"
                  className="mt-1 h-8 text-base"
                />
              </div>
              <div>
                <Label className="text-sm text-gray-600">Sexo</Label>
                <Select value={sex} onValueChange={(v) => { if (v) setSex(v as 'male' | 'female') }}>
                  <SelectTrigger className="mt-1 h-8 text-base">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="female">Femenino</SelectItem>
                    <SelectItem value="male">Masculino</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-sm text-gray-600">Factor de actividad</Label>
                <Select
                  value={activityFactor.toString()}
                  onValueChange={(v) => {
                    if (!v) return
                    setActivityFactor(parseFloat(v))
                    setVctOverride('')
                  }}
                >
                  <SelectTrigger className="mt-1 h-8 text-base">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {ACTIVITY_FACTORS.map((f) => (
                      <SelectItem key={f.value} value={f.value.toString()}>
                        {f.label} (×{f.value})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="rounded-md bg-gray-50 p-3 space-y-2 text-base">
                <div className="flex justify-between">
                  <span className="text-gray-500">MB (Harris-Benedict)</span>
                  <span className="font-medium">{mb !== null ? `${mb} kcal` : '—'}</span>
                </div>
              </div>

              <div>
                <Label className="text-sm text-gray-600">VCT (kcal)</Label>
                <Input
                  type="number"
                  step="10"
                  min="500"
                  value={vctOverride !== '' ? vctOverride : (defaultVct?.toString() ?? '')}
                  onChange={(e) => setVctOverride(e.target.value)}
                  placeholder={defaultVct !== null ? defaultVct.toString() : 'Completar datos'}
                  className="mt-1 h-8 text-base"
                />
                {vctOverride && (
                  <button
                    type="button"
                    className="mt-1 text-sm text-blue-500 underline"
                    onClick={() => setVctOverride('')}
                  >
                    Restaurar calculado
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Section 2: Macro prescription */}
          <div className="rounded-lg border border-gray-200 bg-white p-5 shadow-sm">
            <h2 className="mb-4 text-base font-semibold text-gray-700 uppercase tracking-wide">
              Prescripción de Macros
            </h2>
            <div className="space-y-3">
              <div>
                <Label className="text-sm text-gray-600">HC (g/kg)</Label>
                <Input
                  type="number"
                  step="0.1"
                  min="0"
                  value={hcPerKg}
                  onChange={(e) => setHcPerKg(e.target.value)}
                  className="mt-1 h-8 text-base"
                />
              </div>
              <div>
                <Label className="text-sm text-gray-600">PR (g/kg)</Label>
                <Input
                  type="number"
                  step="0.1"
                  min="0"
                  value={prPerKg}
                  onChange={(e) => setPrPerKg(e.target.value)}
                  className="mt-1 h-8 text-base"
                />
              </div>

              <div className="rounded-md bg-gray-50 p-3 space-y-1 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-500">HC objetivo</span>
                  <span className="font-medium">{hcTarget !== null ? `${hcTarget.toFixed(1)} g` : '—'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">PR objetivo</span>
                  <span className="font-medium">{prTarget !== null ? `${prTarget.toFixed(1)} g` : '—'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">GR objetivo</span>
                  <span className="font-medium">{grTarget !== null ? `${grTarget.toFixed(1)} g` : '—'}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-500">GR % VCT</span>
                  <span className="flex items-center gap-1">
                    {grPct !== null ? `${grPct.toFixed(1)}%` : '—'}
                    {grPct !== null && (
                      <Badge
                        className={`text-sm px-1 py-0 ${
                          grPct >= 20 && grPct <= 35
                            ? 'bg-[#FED7AA]/60 text-[#EA580C]'
                            : 'bg-red-100 text-red-700'
                        }`}
                      >
                        {grPct >= 20 && grPct <= 35 ? 'OK' : 'Ajustar'}
                      </Badge>
                    )}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* ── Center panel: Distribution matrix ───────────────────────── */}
        <div className="min-w-0 flex-1 rounded-lg border border-gray-200 bg-white shadow-sm">
          <div className="border-b border-gray-100 p-4">
            <h2 className="mb-3 text-base font-semibold text-gray-700 uppercase tracking-wide">
              Matriz de Distribución
            </h2>

            {/* Meal management bar */}
            <div className="flex flex-wrap items-center gap-2">
              {meals.map((meal) => (
                <span
                  key={meal}
                  className="inline-flex items-center gap-1 rounded-full bg-[#FFF7ED] border border-[#F97316]/20 px-2 py-0.5 text-sm font-medium text-[#EA580C]"
                >
                  {meal}
                  <button
                    type="button"
                    onClick={() => removeMeal(meal)}
                    className="hover:text-red-600"
                    aria-label={`Eliminar ${meal}`}
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
              <div className="flex items-center gap-1">
                <Input
                  value={newMealName}
                  onChange={(e) => setNewMealName(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addMeal() } }}
                  placeholder="Otra comida..."
                  className="h-7 w-32 text-sm"
                />
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="h-7 px-2"
                  onClick={addMeal}
                >
                  <Plus className="h-3 w-3" />
                </Button>
              </div>
            </div>
          </div>

          <div className="overflow-x-auto p-4">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100">
                  <th className="py-1.5 pr-2 text-left font-medium text-gray-600 min-w-[130px]">Grupo</th>
                  {meals.map((meal) => (
                    <th key={meal} className="py-1.5 px-1 text-center font-medium text-gray-600 min-w-[64px]">
                      {meal}
                    </th>
                  ))}
                  <th className="py-1.5 px-1 text-center font-medium text-gray-600 min-w-[44px]">ICs</th>
                  <th className="py-1.5 px-1 text-center font-medium text-gray-600 min-w-[42px]">HC</th>
                  <th className="py-1.5 px-1 text-center font-medium text-gray-600 min-w-[42px]">PR</th>
                  <th className="py-1.5 px-1 text-center font-medium text-gray-600 min-w-[42px]">GR</th>
                  <th className="py-1.5 px-1 text-center font-medium text-gray-600 min-w-[52px]">kcal</th>
                </tr>
              </thead>
              <tbody>
                {sortedGroups.map((group) => {
                  const t = groupTotals[group.code] ?? { ic: 0, hc: 0, pr: 0, gr: 0, kcal: 0 }
                  return (
                    <tr key={group.code} className="border-b border-gray-50 hover:bg-gray-50">
                      <td className="py-1 pr-2 text-gray-700 font-medium">{group.name}</td>
                      {meals.map((meal) => (
                        <td key={meal} className="py-1 px-1 text-center">
                          <input
                            type="number"
                            step="0.5"
                            min="0"
                            max="20"
                            value={matrix[group.code]?.[meal] ?? 0}
                            onChange={(e) => handleCellChange(group.code, meal, e.target.value)}
                            className="w-14 rounded border border-gray-200 bg-white px-1 py-0.5 text-center text-sm focus:border-[#F97316] focus:outline-none focus:ring-1 focus:ring-[#F97316]"
                          />
                        </td>
                      ))}
                      <td className="py-1 px-1 text-center font-semibold text-gray-800">
                        {t.ic % 1 === 0 ? t.ic : t.ic.toFixed(1)}
                      </td>
                      <td className="py-1 px-1 text-center text-gray-600">{t.hc.toFixed(1)}</td>
                      <td className="py-1 px-1 text-center text-gray-600">{t.pr.toFixed(1)}</td>
                      <td className="py-1 px-1 text-center text-gray-600">{t.gr.toFixed(1)}</td>
                      <td className="py-1 px-1 text-center text-gray-600">{Math.round(t.kcal)}</td>
                    </tr>
                  )
                })}
              </tbody>
              <tfoot>
                {/* Meal kcal totals */}
                <tr className="border-t border-gray-200 bg-gray-50">
                  <td className="py-1.5 pr-2 text-sm font-medium text-gray-500">kcal por comida</td>
                  {meals.map((meal) => (
                    <td key={meal} className="py-1.5 px-1 text-center text-sm font-semibold text-gray-700">
                      {Math.round(mealKcalTotals[meal] ?? 0)}
                    </td>
                  ))}
                  <td colSpan={5} />
                </tr>
                {/* Grand totals */}
                <tr className="border-t-2 border-gray-300 bg-[#FFF7ED]">
                  <td className="py-1.5 pr-2 text-sm font-bold text-gray-700">TOTAL</td>
                  {meals.map((meal) => (
                    <td key={meal} className="py-1.5 px-1" />
                  ))}
                  <td className="py-1.5 px-1 text-center text-sm font-bold text-gray-800">
                    {sortedGroups.reduce((acc, g) => acc + (groupTotals[g.code]?.ic ?? 0), 0).toFixed(1)}
                  </td>
                  <td className="py-1.5 px-1 text-center text-sm font-bold text-[#EA580C]">{grandTotals.hc.toFixed(1)}</td>
                  <td className="py-1.5 px-1 text-center text-sm font-bold text-[#EA580C]">{grandTotals.pr.toFixed(1)}</td>
                  <td className="py-1.5 px-1 text-center text-sm font-bold text-[#EA580C]">{grandTotals.gr.toFixed(1)}</td>
                  <td className="py-1.5 px-1 text-center text-sm font-bold text-[#EA580C]">{Math.round(grandTotals.kcal)}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>

        {/* ── Right panel: Validation ──────────────────────────────────── */}
        <div className="flex w-full flex-col gap-4 lg:w-52 lg:shrink-0">
          <div className="rounded-lg border border-gray-200 bg-white p-5 shadow-sm">
            <h2 className="mb-4 text-base font-semibold text-gray-700 uppercase tracking-wide">
              Validación
            </h2>

            <div className="space-y-3">
              <ValidationRow
                label="HC"
                target={hcTarget}
                actual={grandTotals.hc}
                tolerance={6}
                unit="g"
              />
              <ValidationRow
                label="PR"
                target={prTarget}
                actual={grandTotals.pr}
                tolerance={4}
                unit="g"
              />
              <ValidationRow
                label="GR"
                target={grTarget}
                actual={grandTotals.gr}
                tolerance={3}
                unit="g"
              />
              <ValidationRow
                label="kcal"
                target={vct}
                actual={grandTotals.kcal}
                tolerance={30}
                unit="kcal"
                roundValues
              />
            </div>

            <div className="mt-5 flex justify-center">
              {validation.allPass ? (
                <Badge className="bg-[#F97316] text-white text-base px-4 py-1.5">APROBADO</Badge>
              ) : validation.anyFail ? (
                <Badge className="bg-yellow-400 text-yellow-900 text-base px-4 py-1.5">AJUSTAR</Badge>
              ) : (
                <Badge className="bg-gray-100 text-gray-500 text-base px-4 py-1.5">—</Badge>
              )}
            </div>
          </div>

          {/* Plan metadata + save */}
          <div className="rounded-lg border border-gray-200 bg-white p-5 shadow-sm">
            <h2 className="mb-4 text-base font-semibold text-gray-700 uppercase tracking-wide">
              Guardar Plan
            </h2>
            <div className="space-y-3">
              <div>
                <Label className="text-sm text-gray-600">Título del plan</Label>
                <Input
                  value={planTitle}
                  onChange={(e) => setPlanTitle(e.target.value)}
                  placeholder="Nombre del plan"
                  className="mt-1 h-8 text-base"
                />
              </div>
              <div>
                <Label className="text-sm text-gray-600">Válido desde (opc.)</Label>
                <Input
                  type="date"
                  value={validFrom}
                  onChange={(e) => setValidFrom(e.target.value)}
                  className="mt-1 h-8 text-base"
                />
              </div>
              <Button
                onClick={handleSave}
                disabled={saving || !planTitle.trim()}
                className="w-full"
              >
                {saving ? 'Guardando...' : 'Guardar Plan'}
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

// ── Sub-component ─────────────────────────────────────────────────────────────

type ValidationRowProps = {
  label: string
  target: number | null
  actual: number
  tolerance: number
  unit: string
  roundValues?: boolean
}

function ValidationRow({ label, target, actual, tolerance, unit, roundValues }: ValidationRowProps) {
  const display = (v: number) => (roundValues ? Math.round(v).toString() : v.toFixed(1))

  if (target === null) {
    return (
      <div className="text-sm">
        <div className="flex justify-between mb-0.5">
          <span className="font-medium text-gray-700">{label}</span>
          <span className="text-gray-400">—</span>
        </div>
        <div className="text-gray-500">Real: {display(actual)} {unit}</div>
      </div>
    )
  }

  const delta = actual - target
  const ok = Math.abs(delta) <= tolerance

  return (
    <div className={`rounded-md p-2 text-sm ${ok ? 'bg-[#FFF7ED]' : 'bg-red-50'}`}>
      <div className="flex justify-between mb-0.5">
        <span className="font-medium text-gray-700">{label}</span>
        <span className={`font-semibold ${ok ? 'text-[#EA580C]' : 'text-red-700'}`}>
          {delta > 0 ? '+' : ''}{display(delta)} {unit}
        </span>
      </div>
      <div className="flex justify-between text-gray-500">
        <span>Obj: {display(target)}</span>
        <span>Real: {display(actual)}</span>
      </div>
    </div>
  )
}
