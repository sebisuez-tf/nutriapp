/**
 * lib/anthropometry/calculator.ts
 *
 * Pure TypeScript functions for ISAK-based 5-mass fractionation (Kerr method).
 *
 * Formula sources:
 *   - Kerr D. (1988) An anthropometric method for fractionation of skin,
 *     adipose, bone, muscle and residual tissue masses in males and females
 *     age 6 to 77 years. MSc Thesis, Simon Fraser University.
 *   - Ross W.D. & Marfell-Jones M.J. (1991) Kinanthropometry. In:
 *     Physiological Testing of the High-Performance Athlete. Human Kinetics.
 *   - Martin A.D. et al. (1990) Skeletal muscle mass estimated by landmarked
 *     rib cage breadths. Journal of Anatomy, 166, 131-145.
 *   - Yuhasz M.S. (1974) Physical Fitness Manual. University of Western Ontario.
 *   - Harris J.A. & Benedict F.G. (1919) Revised by Roza & Shizgal 1984.
 *   - ARGOREF (population reference norms for Argentina).
 *
 * TODO: validar con Annette cada constante antes de uso clínico.
 */

// ─── Interfaces ───────────────────────────────────────────────────────────────

export interface ISAKMeasurements {
  weight_kg: number
  height_cm: number
  sitting_height_cm?: number
  // Diameters (cm)
  biacromial_diameter?: number
  thorax_transverse_diameter?: number
  thorax_ap_diameter?: number
  bi_iliocristal_diameter?: number
  humeral_diameter?: number
  femoral_diameter?: number
  // Circumferences (cm)
  head_circumference?: number
  relaxed_arm_circumference?: number
  flexed_arm_circumference?: number
  forearm_circumference?: number
  mesoesternal_thorax_circumference?: number
  waist_circumference?: number
  hip_circumference?: number
  upper_thigh_circumference?: number
  medial_thigh_circumference?: number
  max_calf_circumference?: number
  chest_circumference?: number
  arm_circumference?: number
  thigh_circumference?: number
  calf_circumference?: number
  // Skinfolds (mm)
  triceps_skinfold?: number
  subscapular_skinfold?: number
  supraspinal_skinfold?: number
  abdominal_skinfold?: number
  medial_thigh_skinfold?: number
  calf_skinfold?: number
  suprailiac_skinfold?: number
  thigh_skinfold?: number
}

export type Sex = 'male' | 'female'

export interface MassResult {
  kg: number
  pct: number
}

export interface FiveMassResult {
  skin: MassResult
  adipose: MassResult
  muscle: MassResult
  residual: MassResult
  bone: MassResult
  massSum: number
  skinfoldSum6: number
  imO: number            // muscle/bone ratio (IM:O index)
  validationError: number // abs(massSum - weight_kg) — should be < 1 kg
}

export interface ArgorefNorms {
  mean: number
  stdDev: number
}

// ─── Activity Factor Constants ─────────────────────────────────────────────────

/** Physical Activity Level (PAL) multipliers for Total Energy Expenditure (TEE). */
export const ACTIVITY_FACTORS = {
  sedentary:           { label: 'Sedentario (sin ejercicio)',            value: 1.2  },
  light:               { label: 'Ligero (1-3 días/semana)',              value: 1.375 },
  moderate:            { label: 'Moderado (3-5 días/semana)',            value: 1.55 },
  active:              { label: 'Activo (6-7 días/semana)',              value: 1.725 },
  very_active:         { label: 'Muy activo (2x/día o trabajo físico)',  value: 1.9  },
} as const

export type ActivityLevel = keyof typeof ACTIVITY_FACTORS

// ─── Helper: Skinfold sum 6 (ISAK standard six sites) ────────────────────────

/**
 * Calculates the ISAK 6-site skinfold sum (mm).
 * Sites: triceps, subscapular, supraspinal, abdominal, medial thigh, calf.
 * Note: supraspinal is preferred over suprailiac; falls back to suprailiac
 *       if supraspinal is not available. TODO: validar con Annette.
 */
export function calculateSkinfoldSum6(m: ISAKMeasurements): number {
  const triceps      = m.triceps_skinfold ?? 0
  const subscapular  = m.subscapular_skinfold ?? 0
  const supraspinal  = m.supraspinal_skinfold ?? m.suprailiac_skinfold ?? 0
  const abdominal    = m.abdominal_skinfold ?? 0
  const medialThigh  = m.medial_thigh_skinfold ?? m.thigh_skinfold ?? 0
  const calf         = m.calf_skinfold ?? 0
  return triceps + subscapular + supraspinal + abdominal + medialThigh + calf
}

// ─── Skin Mass ────────────────────────────────────────────────────────────────

/**
 * Estimates skin mass using DuBois Body Surface Area.
 * BSA (m²) = 0.0071 × height_cm^0.725 × weight_kg^0.425  (DuBois & DuBois 1916)
 * skin_kg = BSA × (density × mean_thickness)
 *
 * Constant derivation (Kerr 1988, MSc Thesis, Simon Fraser University):
 *   density ≈ 1.10 g/cm³;  mean skin thickness ≈ 1.66 mm
 *   → 1.10 g/cm³ × 0.166 cm = 0.1826 g/cm² = 1.826 kg/m²  ≈ 1.82 kg/m²
 *   As cited in Ross W.D. & Marfell-Jones M.J. (1991) Kinanthropometry.
 *
 * Yields ~3–5 kg for typical adults (~4–7 % BW), consistent with cadaveric data.
 * The previous constant (7.941) was erroneous — it produced 12–15 kg due to a
 * unit-conversion mistake (confused g/cm² with kg/m²).
 */
export function calculateSkinMass(
  weight_kg: number,
  height_cm: number,
  _sex: Sex // Kerr (1988) reports no sex-specific constant for skin mass
): number {
  // 1.10 g/cm³ × 0.166 cm thickness → 0.1826 g/cm² → 1.82 kg/m²
  const SKIN_CONSTANT_KG_PER_M2 = 1.82
  const bsa = 0.0071 * Math.pow(height_cm, 0.725) * Math.pow(weight_kg, 0.425)
  return Math.max(0, bsa * SKIN_CONSTANT_KG_PER_M2)
}

// ─── Adipose Mass ─────────────────────────────────────────────────────────────

/**
 * Estimates adipose mass using Yuhasz (1974) skinfold equations.
 * These estimate body fat fraction from the 6-site sum.
 *
 * Male:   fat% = 0.1051 × S6 + 2.585
 * Female: fat% = 0.1548 × S6 + 3.580
 *
 * TODO: validar con Annette — la formulación exacta de Kerr 1988 difiere
 *       de Yuhasz. Kerr utiliza un factor de corrección por densidad del
 *       tejido adiposo. Usar esta implementación como aproximación inicial.
 *
 * Returns adipose mass in kg.
 */
export function calculateAdiposeMass(
  weight_kg: number,
  skinfoldSum6: number,
  sex: Sex
): number {
  let fatFraction: number
  if (sex === 'male') {
    fatFraction = (0.1051 * skinfoldSum6 + 2.585) / 100
  } else {
    fatFraction = (0.1548 * skinfoldSum6 + 3.580) / 100
  }
  // Clamp to physiologically plausible range (3-60%)
  fatFraction = Math.min(Math.max(fatFraction, 0.03), 0.60)
  return weight_kg * fatFraction
}

// ─── Bone Mass ────────────────────────────────────────────────────────────────

/**
 * Estimates skeletal mass using Martin et al. (1990).
 * bone_kg = 3.02 × (Ht × r_D × r_F × r_H × 400)^0.712   [original units]
 *
 * Where:
 *   Ht = height in m
 *   r_D = biacromial diameter in cm (× 0.01 → m)
 *   r_F = femoral (bicondylar) diameter in cm (× 0.01 → m)
 *   r_H = humeral (biepicondylar) diameter in cm (× 0.01 → m)
 *   400 = correction factor from original Martin equation
 *
 * TODO: validar con Annette — la fórmula de Martin requiere diámetros
 *       biepicondilares específicos. El factor 400 y el exponente 0.712
 *       son los reportados en Drinkwater & Ross (1980) vía Kerr.
 *       Confirmar que los valores de referencia corresponden a la versión
 *       utilizada por ISAK Level 2 en Argentina.
 *
 * Returns bone mass in kg, or null if required measurements are missing.
 */
export function calculateBoneMass(
  height_cm: number,
  biacromial_diameter?: number,
  femoral_diameter?: number,
  humeral_diameter?: number
): number | null {
  if (
    biacromial_diameter === undefined ||
    femoral_diameter === undefined ||
    humeral_diameter === undefined
  ) {
    return null
  }
  const Ht = height_cm * 0.01 // cm → m
  const rD = biacromial_diameter * 0.01 // cm → m
  const rF = femoral_diameter * 0.01
  const rH = humeral_diameter * 0.01
  // TODO: validar con Annette el factor de escala exacto (400 vs. otros)
  const bone_kg = 3.02 * Math.pow(Ht * rD * rF * rH * 400, 0.712)
  return Math.max(0, bone_kg)
}

// ─── Residual Mass ────────────────────────────────────────────────────────────

/**
 * Estimates residual (organ + visceral) mass using Kerr (1988) constants.
 *
 * Male:   residual_kg = weight_kg × 0.241
 * Female: residual_kg = weight_kg × 0.209
 *
 * TODO: validar con Annette — estas son las constantes estándar de Kerr 1988.
 *       Algunos autores actualizados reportan ligeras variaciones.
 */
export function calculateResidualMass(weight_kg: number, sex: Sex): number {
  // TODO: validar con Annette
  const RESIDUAL_CONSTANT = sex === 'male' ? 0.241 : 0.209
  return weight_kg * RESIDUAL_CONSTANT
}

// ─── Muscle Mass ──────────────────────────────────────────────────────────────

/**
 * Estimates muscle mass by difference (Kerr 1988):
 * muscle_kg = weight_kg - (skin_kg + adipose_kg + bone_kg + residual_kg)
 *
 * Will return 0 if result is negative (indicates measurement inconsistency).
 */
export function calculateMuscleMass(
  weight_kg: number,
  skin_kg: number,
  adipose_kg: number,
  bone_kg: number,
  residual_kg: number
): number {
  const muscle = weight_kg - (skin_kg + adipose_kg + bone_kg + residual_kg)
  return Math.max(0, muscle)
}

// ─── IM:O Index ───────────────────────────────────────────────────────────────

/**
 * Muscle-to-Bone ratio (IM:O index).
 * Typical range: 4.5–6.0 for adults.
 */
export function calculateIMO(muscle_kg: number, bone_kg: number): number {
  if (bone_kg <= 0) return 0
  return muscle_kg / bone_kg
}

// ─── Z-Score ─────────────────────────────────────────────────────────────────

/**
 * Calculates a standard z-score.
 * z = (value - mean) / stdDev
 */
export function calculateZScore(value: number, mean: number, stdDev: number): number {
  if (stdDev <= 0) return 0
  return (value - mean) / stdDev
}

/**
 * Approximates the percentile rank from a z-score using the normal distribution.
 * Uses a polynomial approximation of the CDF accurate to ±0.0005.
 * Source: Abramowitz & Stegun 26.2.17.
 */
export function getArgorefPercentile(zScore: number): number {
  const z = Math.abs(zScore)
  const t = 1 / (1 + 0.2316419 * z)
  const poly =
    t * (0.319381530 +
      t * (-0.356563782 +
        t * (1.781477937 +
          t * (-1.821255978 +
            t * 1.330274429))))
  const pdf = Math.exp(-0.5 * z * z) / Math.sqrt(2 * Math.PI)
  const cdf = 1 - pdf * poly
  return zScore >= 0 ? cdf * 100 : (1 - cdf) * 100
}

// ─── Main 5-Mass Calculator ──────────────────────────────────────────────────

/**
 * Calculates the full Kerr 5-mass fractionation.
 *
 * @param m - ISAK measurements object
 * @param sex - patient sex ('male' | 'female')
 * @returns FiveMassResult with all 5 masses plus derived indices
 *
 * Note: bone mass requires biacromial, femoral, and humeral diameters.
 *       If any are missing, bone mass is estimated as sex-specific fraction:
 *       male ≈ 16.5% of weight, female ≈ 17.7% of weight (Kerr fallback).
 *       TODO: validar con Annette el fallback apropiado.
 */
export function calculateFiveMasses(m: ISAKMeasurements, sex: Sex): FiveMassResult {
  const { weight_kg, height_cm } = m

  // 1. Skinfold sum (6 sites)
  const skinfoldSum6 = calculateSkinfoldSum6(m)

  // 2. Skin mass
  const skin_kg = calculateSkinMass(weight_kg, height_cm, sex)

  // 3. Adipose mass
  const adipose_kg = calculateAdiposeMass(weight_kg, skinfoldSum6, sex)

  // 4. Bone mass (with fallback if diameters missing)
  let bone_kg = calculateBoneMass(
    height_cm,
    m.biacromial_diameter,
    m.femoral_diameter,
    m.humeral_diameter
  )
  if (bone_kg === null) {
    // Fallback: Kerr-based fraction — TODO: validar con Annette
    const BONE_FRACTION = sex === 'male' ? 0.165 : 0.177
    bone_kg = weight_kg * BONE_FRACTION
  }

  // 5. Residual mass
  const residual_kg = calculateResidualMass(weight_kg, sex)

  // 6. Muscle mass (by difference)
  const muscle_kg = calculateMuscleMass(weight_kg, skin_kg, adipose_kg, bone_kg, residual_kg)

  // 7. Mass sum and validation
  const massSum = skin_kg + adipose_kg + bone_kg + residual_kg + muscle_kg
  const validationError = Math.abs(massSum - weight_kg)

  // 8. Percentages
  const toMassResult = (kg: number): MassResult => ({
    kg,
    pct: weight_kg > 0 ? (kg / weight_kg) * 100 : 0,
  })

  // 9. IM:O index
  const imO = calculateIMO(muscle_kg, bone_kg)

  return {
    skin:    toMassResult(skin_kg),
    adipose: toMassResult(adipose_kg),
    muscle:  toMassResult(muscle_kg),
    residual:toMassResult(residual_kg),
    bone:    toMassResult(bone_kg),
    massSum,
    skinfoldSum6,
    imO,
    validationError,
  }
}

// ─── Harris-Benedict (Roza & Shizgal 1984 revision) ─────────────────────────

/**
 * Calculates Basal Metabolic Rate (BMR) using the revised Harris-Benedict equation.
 * Revision: Roza A.M. & Shizgal H.M. (1984) American Journal of Clinical Nutrition.
 *
 * Male:   BMR = 88.362 + (13.397 × weight_kg) + (4.799 × height_cm) - (5.677 × age)
 * Female: BMR = 447.593 + (9.247 × weight_kg) + (3.098 × height_cm) - (4.330 × age)
 *
 * @returns BMR in kcal/day
 */
export function calculateHarrisBenedict(
  weight_kg: number,
  height_cm: number,
  age: number,
  sex: Sex
): number {
  if (sex === 'male') {
    return 88.362 + 13.397 * weight_kg + 4.799 * height_cm - 5.677 * age
  } else {
    return 447.593 + 9.247 * weight_kg + 3.098 * height_cm - 4.330 * age
  }
}

// ─── VCT (Total Caloric Value) Helpers ───────────────────────────────────────

/**
 * Calculates Total Daily Energy Expenditure (TDEE) = BMR × activity factor.
 *
 * @param bmr - Basal Metabolic Rate in kcal/day
 * @param activityLevel - key from ACTIVITY_FACTORS
 * @returns TDEE in kcal/day
 */
export function calculateTDEE(bmr: number, activityLevel: ActivityLevel): number {
  return bmr * ACTIVITY_FACTORS[activityLevel].value
}

/**
 * Calculates macro distribution from total kcal and target ratios.
 *
 * @param totalKcal - total daily energy in kcal
 * @param carbsPct   - % of kcal from carbohydrates (0-100)
 * @param proteinPct - % of kcal from protein (0-100)
 * @param fatPct     - % of kcal from fat (0-100)
 * @returns macros in grams/day
 */
export function calculateMacrosFromKcal(
  totalKcal: number,
  carbsPct: number,
  proteinPct: number,
  fatPct: number
): { carbs_g: number; protein_g: number; fat_g: number } {
  return {
    carbs_g:   (totalKcal * carbsPct   / 100) / 4,
    protein_g: (totalKcal * proteinPct / 100) / 4,
    fat_g:     (totalKcal * fatPct     / 100) / 9,
  }
}

/**
 * Calculates protein target in g/day based on body weight and g/kg factor.
 * Common ranges:
 *   - Sedentary adults:     0.8 g/kg
 *   - Active adults:        1.2–1.7 g/kg
 *   - Athletes / hypertrophy: 1.6–2.2 g/kg
 */
export function calculateProteinTarget(
  weight_kg: number,
  gramsPerKg: number
): number {
  return weight_kg * gramsPerKg
}
