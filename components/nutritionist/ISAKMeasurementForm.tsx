'use client'

import { useState, useCallback } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { createISAKMeasurementAction } from '@/lib/actions/measurements'
import { calculateSkinfoldSum6 } from '@/lib/anthropometry/calculator'
import type { ISAKMeasurements } from '@/lib/anthropometry/calculator'

// ─── Types ────────────────────────────────────────────────────────────────────

interface ISAKMeasurementFormProps {
  patientId: string
  patientSex: 'male' | 'female' | 'other'
  patientName: string
  onSuccess?: (measurementId: string) => void
}

type FormValues = Partial<Record<string, number | string>>

// ─── Step field definitions ───────────────────────────────────────────────────

const STEP1_FIELDS = [
  { name: 'measured_at', label: 'Fecha de medición', type: 'date', required: true, step: undefined },
  { name: 'weight_kg', label: 'Peso (kg)', type: 'number', required: true, step: '0.1', placeholder: '70.0' },
  { name: 'height_cm', label: 'Talla (cm)', type: 'number', required: true, step: '0.1', placeholder: '170.0' },
  { name: 'sitting_height_cm', label: 'Talla sentado (cm)', type: 'number', required: false, step: '0.1', placeholder: '90.0' },
  { name: 'measurement_method', label: 'Método de medición', type: 'text', required: false, step: undefined, placeholder: 'ISAK' },
]

const STEP2_FIELDS = [
  { name: 'biacromial_diameter', label: 'Biacromial', desc: 'Distancia entre los dos acromios', step: '0.01' },
  { name: 'thorax_transverse_diameter', label: 'Tórax transverso', desc: 'Diámetro transverso del tórax a nivel mesoesternal', step: '0.01' },
  { name: 'thorax_ap_diameter', label: 'Tórax antero-posterior', desc: 'Diámetro sagital del tórax a nivel mesoesternal', step: '0.01' },
  { name: 'bi_iliocristal_diameter', label: 'Bi-iliocrestídeo', desc: 'Distancia entre las dos crestas ilíacas (punto más lateral)', step: '0.01' },
  { name: 'humeral_diameter', label: 'Humeral (biepicondilar)', desc: 'Diámetro biepicondilar del húmero con el codo a 90°', step: '0.01' },
  { name: 'femoral_diameter', label: 'Femoral (biepicondilar)', desc: 'Diámetro biepicondilar del fémur con rodilla a 90°', step: '0.01' },
]

const STEP3_FIELDS = [
  { name: 'head_circumference', label: 'Cabeza', step: '0.1' },
  { name: 'relaxed_arm_circumference', label: 'Brazo relajado', step: '0.1' },
  { name: 'flexed_arm_circumference', label: 'Brazo flexionado en tensión', step: '0.1' },
  { name: 'forearm_circumference', label: 'Antebrazo máximo', step: '0.1' },
  { name: 'mesoesternal_thorax_circumference', label: 'Tórax mesoesternal', step: '0.1' },
  { name: 'waist_circumference', label: 'Cintura (mínima)', step: '0.1' },
  { name: 'hip_circumference', label: 'Cadera (máxima)', step: '0.1' },
  { name: 'upper_thigh_circumference', label: 'Muslo (máximo/superior)', step: '0.1' },
  { name: 'medial_thigh_circumference', label: 'Muslo medial', step: '0.1' },
  { name: 'max_calf_circumference', label: 'Pantorrilla (máxima)', step: '0.1' },
  { name: 'chest_circumference', label: 'Tórax (perímetro de pecho)', step: '0.1' },
]

const STEP4_FIELDS = [
  { name: 'triceps_skinfold', label: 'Tríceps' },
  { name: 'subscapular_skinfold', label: 'Subescapular' },
  { name: 'supraspinal_skinfold', label: 'Supraespinal' },
  { name: 'abdominal_skinfold', label: 'Abdominal' },
  { name: 'medial_thigh_skinfold', label: 'Muslo medial' },
  { name: 'calf_skinfold', label: 'Pantorrilla' },
]

// ─── Progress Bar ─────────────────────────────────────────────────────────────

function ProgressBar({ step, total }: { step: number; total: number }) {
  return (
    <div className="mb-6">
      <div className="flex items-center justify-between mb-2">
        <span className="text-base font-medium text-gray-700">
          Paso {step} de {total}
        </span>
        <span className="text-sm text-gray-500">
          {step === 1 ? 'Datos básicos' : step === 2 ? 'Diámetros' : step === 3 ? 'Perímetros' : 'Pliegues'}
        </span>
      </div>
      <div className="flex gap-1">
        {Array.from({ length: total }).map((_, i) => (
          <div
            key={i}
            className={`h-2 flex-1 rounded-full transition-colors ${
              i < step ? 'bg-[#F97316]' : 'bg-gray-200'
            }`}
          />
        ))}
      </div>
    </div>
  )
}

// ─── Field input ──────────────────────────────────────────────────────────────

interface FieldInputProps {
  name: string
  label: string
  type?: string
  required?: boolean
  step?: string
  placeholder?: string
  description?: string
  value: string | number | undefined
  onChange: (name: string, value: string) => void
}

function FieldInput({
  name,
  label,
  type = 'number',
  required = false,
  step,
  placeholder,
  description,
  value,
  onChange,
}: FieldInputProps) {
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={name} className="text-base font-medium text-gray-700">
        {label}
        {required && <span className="ml-0.5 text-red-500">*</span>}
      </label>
      <input
        id={name}
        name={name}
        type={type}
        step={step}
        placeholder={placeholder}
        value={value ?? ''}
        onChange={(e) => onChange(name, e.target.value)}
        className="rounded-md border border-gray-300 px-3 py-2 text-base shadow-sm focus:border-[#F97316] focus:outline-none focus:ring-1 focus:ring-[#F97316]"
      />
      {description && (
        <p className="text-sm text-gray-400">{description}</p>
      )}
    </div>
  )
}

// ─── Live BMI ─────────────────────────────────────────────────────────────────

function LiveBMI({ weight, height }: { weight: number | undefined; height: number | undefined }) {
  if (!weight || !height || height <= 0) return null
  const bmi = weight / Math.pow(height / 100, 2)
  const category =
    bmi < 18.5 ? 'Bajo peso' :
    bmi < 25 ? 'Normal' :
    bmi < 30 ? 'Sobrepeso' : 'Obesidad'
  const color =
    bmi < 18.5 ? 'text-blue-600' :
    bmi < 25 ? 'text-[#F97316]' :
    bmi < 30 ? 'text-yellow-600' : 'text-red-600'
  return (
    <div className="mt-2 flex items-center gap-2 rounded-md border border-gray-100 bg-gray-50 px-3 py-2 text-base">
      <span className="text-gray-500">IMC en vivo:</span>
      <span className={`font-bold ${color}`}>{bmi.toFixed(1)}</span>
      <span className={`text-sm ${color}`}>({category})</span>
    </div>
  )
}

// ─── Live Skinfold Sum ────────────────────────────────────────────────────────

function LiveSkinfoldSum({ values }: { values: FormValues }) {
  const partial: ISAKMeasurements = {
    weight_kg: 0,
    height_cm: 0,
    triceps_skinfold: values.triceps_skinfold ? parseFloat(String(values.triceps_skinfold)) : undefined,
    subscapular_skinfold: values.subscapular_skinfold ? parseFloat(String(values.subscapular_skinfold)) : undefined,
    supraspinal_skinfold: values.supraspinal_skinfold ? parseFloat(String(values.supraspinal_skinfold)) : undefined,
    abdominal_skinfold: values.abdominal_skinfold ? parseFloat(String(values.abdominal_skinfold)) : undefined,
    medial_thigh_skinfold: values.medial_thigh_skinfold ? parseFloat(String(values.medial_thigh_skinfold)) : undefined,
    calf_skinfold: values.calf_skinfold ? parseFloat(String(values.calf_skinfold)) : undefined,
  }
  const sum = calculateSkinfoldSum6(partial)
  return (
    <div className="mt-4 flex items-center gap-2 rounded-md border border-[#F97316]/15 bg-[#FFF7ED] px-4 py-3 text-base">
      <span className="text-gray-600">Suma 6 pliegues (Σ6P):</span>
      <span className="text-lg font-bold text-[#EA580C]">{sum.toFixed(1)} mm</span>
    </div>
  )
}

// ─── Main Component ───────────────────────────────────────────────────────────

export function ISAKMeasurementForm({
  patientId,
  patientSex,
  patientName,
  onSuccess,
}: ISAKMeasurementFormProps) {
  const [step, setStep] = useState(1)
  const [formData, setFormData] = useState<FormValues>({
    measurement_method: 'ISAK',
  })
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleChange = useCallback((name: string, value: string) => {
    setFormData((prev) => ({ ...prev, [name]: value }))
  }, [])

  const handleNext = () => {
    if (step === 1) {
      if (!formData.measured_at) {
        toast.error('La fecha de medición es requerida')
        return
      }
      if (!formData.weight_kg) {
        toast.error('El peso es requerido')
        return
      }
      if (!formData.height_cm) {
        toast.error('La talla es requerida')
        return
      }
    }
    setStep((s) => Math.min(s + 1, 4))
  }

  const handlePrev = () => setStep((s) => Math.max(s - 1, 1))

  const handleSaveDraft = () => {
    try {
      localStorage.setItem(`isak_draft_${patientId}`, JSON.stringify(formData))
      toast.success('Borrador guardado')
    } catch {
      toast.error('No se pudo guardar el borrador')
    }
  }

  const handleSubmit = async () => {
    setIsSubmitting(true)
    try {
      const fd = new FormData()
      fd.set('patient_sex', patientSex === 'other' ? 'female' : patientSex)
      for (const [key, val] of Object.entries(formData)) {
        if (val !== undefined && val !== '') {
          fd.set(key, String(val))
        }
      }
      const result = await createISAKMeasurementAction(patientId, fd)
      if (result.success) {
        toast.success('Medición ISAK registrada')
        // Clear draft
        try { localStorage.removeItem(`isak_draft_${patientId}`) } catch {}
        onSuccess?.(result.data)
      } else {
        toast.error(result.error ?? 'Error al guardar')
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  const weight = formData.weight_kg ? parseFloat(String(formData.weight_kg)) : undefined
  const height = formData.height_cm ? parseFloat(String(formData.height_cm)) : undefined

  return (
    <div className="mx-auto max-w-2xl">
      <div className="rounded-xl border border-gray-200/80 bg-white p-6 shadow-[0_1px_4px_0_rgba(0,0,0,0.04)]">
        <ProgressBar step={step} total={4} />

        {/* Step 1: Datos Básicos */}
        {step === 1 && (
          <div className="space-y-4">
            <h2 className="text-lg font-semibold text-gray-900">Peso y Talla</h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {STEP1_FIELDS.map((f) => (
                <FieldInput
                  key={f.name}
                  name={f.name}
                  label={f.label}
                  type={f.type}
                  required={f.required}
                  step={f.step}
                  placeholder={'placeholder' in f ? f.placeholder : undefined}
                  value={formData[f.name] as string | undefined}
                  onChange={handleChange}
                />
              ))}
            </div>
            <LiveBMI weight={weight} height={height} />
          </div>
        )}

        {/* Step 2: Diámetros */}
        {step === 2 && (
          <div className="space-y-4">
            <h2 className="text-lg font-semibold text-gray-900">Diámetros óseos (cm)</h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {STEP2_FIELDS.map((f) => (
                <FieldInput
                  key={f.name}
                  name={f.name}
                  label={f.label}
                  step={f.step}
                  description={f.desc}
                  value={formData[f.name] as number | undefined}
                  onChange={handleChange}
                />
              ))}
            </div>
          </div>
        )}

        {/* Step 3: Perímetros */}
        {step === 3 && (
          <div className="space-y-4">
            <h2 className="text-lg font-semibold text-gray-900">Perímetros corporales (cm)</h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {STEP3_FIELDS.map((f) => (
                <FieldInput
                  key={f.name}
                  name={f.name}
                  label={f.label}
                  step={f.step}
                  value={formData[f.name] as number | undefined}
                  onChange={handleChange}
                />
              ))}
            </div>
          </div>
        )}

        {/* Step 4: Pliegues */}
        {step === 4 && (
          <div className="space-y-4">
            <h2 className="text-lg font-semibold text-gray-900">Pliegues cutáneos (mm)</h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {STEP4_FIELDS.map((f) => (
                <FieldInput
                  key={f.name}
                  name={f.name}
                  label={f.label}
                  step="0.1"
                  value={formData[f.name] as number | undefined}
                  onChange={handleChange}
                />
              ))}
            </div>
            <LiveSkinfoldSum values={formData} />
          </div>
        )}

        {/* Navigation */}
        <div className="mt-6 flex items-center justify-between border-t border-gray-100 pt-4">
          <div className="flex gap-2">
            {step > 1 && (
              <Button variant="outline" onClick={handlePrev} disabled={isSubmitting}>
                Anterior
              </Button>
            )}
            <Button
              variant="ghost"
              size="sm"
              onClick={handleSaveDraft}
              disabled={isSubmitting}
              className="text-gray-500"
            >
              Guardar borrador
            </Button>
          </div>

          <div>
            {step < 4 ? (
              <Button
                onClick={handleNext}
                className="bg-[#F97316] hover:bg-[#EA580C] text-white"
              >
                Siguiente
              </Button>
            ) : (
              <Button
                onClick={handleSubmit}
                disabled={isSubmitting}
                className="bg-[#F97316] hover:bg-[#EA580C] text-white"
              >
                {isSubmitting ? 'Guardando...' : 'Calcular y Guardar'}
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
