'use server'

import { db } from '@/lib/db'
import { mealPlans, quantitativeDistributions } from '@/lib/db/schema'
import { requireRole } from '@/lib/actions/auth'
import { revalidatePath } from 'next/cache'
import { eq } from 'drizzle-orm'

type DistributionEntry = {
  group_code: string
  meal_name: string
  exchange_count: number
  sort_order: number
}

export async function createQuantitativePlanAction(
  patientId: string,
  formData: FormData
): Promise<{ success: boolean; data?: string; error?: string }> {
  const { nutritionist } = await requireRole(['nutritionist', 'super_admin'])

  if (!nutritionist) {
    return { success: false, error: 'Nutricionista no encontrado' }
  }

  try {
    const title = (formData.get('title') as string | null)?.trim()
    if (!title) {
      return { success: false, error: 'El título es requerido' }
    }

    const mb_kcal = parseInt(formData.get('mb_kcal') as string, 10)
    const vct_kcal = parseInt(formData.get('vct_kcal') as string, 10)
    const activity_factor = parseFloat(formData.get('activity_factor') as string)
    const hc_g_per_kg = parseFloat(formData.get('hc_g_per_kg') as string)
    const pr_g_per_kg = parseFloat(formData.get('pr_g_per_kg') as string)
    const total_protein_g = parseFloat(formData.get('total_protein_g') as string)
    const total_carbs_g = parseFloat(formData.get('total_carbs_g') as string)
    const total_fat_g = parseFloat(formData.get('total_fat_g') as string)
    const total_calories = parseInt(formData.get('total_calories') as string, 10)
    const valid_from = (formData.get('valid_from') as string | null) || null

    const distributionsRaw = formData.get('distributions') as string | null
    const distributions: DistributionEntry[] = distributionsRaw
      ? (JSON.parse(distributionsRaw) as DistributionEntry[])
      : []

    const [plan] = await db
      .insert(mealPlans)
      .values({
        nutritionist_id: nutritionist.id,
        patient_id: patientId,
        title,
        plan_type: 'quantitative',
        status: 'active',
        mb_kcal: isNaN(mb_kcal) ? null : mb_kcal,
        vct_kcal: isNaN(vct_kcal) ? null : vct_kcal,
        activity_factor: isNaN(activity_factor) ? null : activity_factor.toString(),
        hc_g_per_kg: isNaN(hc_g_per_kg) ? null : hc_g_per_kg.toString(),
        pr_g_per_kg: isNaN(pr_g_per_kg) ? null : pr_g_per_kg.toString(),
        total_protein_g: isNaN(total_protein_g) ? null : total_protein_g.toString(),
        total_carbs_g: isNaN(total_carbs_g) ? null : total_carbs_g.toString(),
        total_fat_g: isNaN(total_fat_g) ? null : total_fat_g.toString(),
        total_calories: isNaN(total_calories) ? null : total_calories,
        valid_from: valid_from || null,
      })
      .returning()

    const toInsert = distributions.filter((d) => d.exchange_count > 0)

    if (toInsert.length > 0) {
      await db.insert(quantitativeDistributions).values(
        toInsert.map((d) => ({
          meal_plan_id: plan.id,
          group_code: d.group_code,
          meal_name: d.meal_name,
          exchange_count: d.exchange_count.toString(),
          sort_order: d.sort_order,
        }))
      )
    }

    revalidatePath('/nutritionist/patients/' + patientId)
    revalidatePath('/nutritionist/plans')

    return { success: true, data: plan.id }
  } catch (err) {
    console.error('createQuantitativePlanAction error:', err)
    return { success: false, error: 'Error al crear el plan cuantitativo' }
  }
}

export async function getQuantitativePlanAction(planId: string) {
  await requireRole(['nutritionist', 'super_admin'])

  const plan = await db
    .select()
    .from(mealPlans)
    .where(eq(mealPlans.id, planId))
    .limit(1)
    .then((r) => r[0] ?? null)

  if (!plan) return null

  const distributions = await db
    .select()
    .from(quantitativeDistributions)
    .where(eq(quantitativeDistributions.meal_plan_id, planId))
    .orderBy(quantitativeDistributions.sort_order)

  return { plan, distributions }
}
