'use server'

import { db } from '@/lib/db'
import { exchangeGroups, exchangeFoods } from '@/lib/db/schema'
import { requireRole } from '@/lib/actions/auth'
import { revalidatePath } from 'next/cache'
import { eq, asc } from 'drizzle-orm'
import type { ActionResult } from '@/types'

export async function getExchangeGroupsWithFoods() {
  const groups = await db
    .select()
    .from(exchangeGroups)
    .orderBy(asc(exchangeGroups.display_order))

  const foods = await db.select().from(exchangeFoods)

  return groups.map((group) => ({
    ...group,
    foods: foods.filter((food) => food.group_id === group.id),
  }))
}

export async function addExchangeFoodAction(
  groupId: string,
  data: {
    food_name: string
    portion_description: string
    portion_grams?: number
    notes?: string
  }
): Promise<ActionResult<string>> {
  await requireRole(['nutritionist', 'super_admin'])

  if (!groupId) {
    return { success: false, error: 'Grupo requerido' }
  }
  if (!data.food_name?.trim()) {
    return { success: false, error: 'Nombre del alimento requerido' }
  }
  if (!data.portion_description?.trim()) {
    return { success: false, error: 'Descripción de la porción requerida' }
  }

  try {
    const [inserted] = await db
      .insert(exchangeFoods)
      .values({
        group_id: groupId,
        food_name: data.food_name.trim(),
        portion_description: data.portion_description.trim(),
        portion_grams:
          data.portion_grams != null ? String(data.portion_grams) : null,
        notes: data.notes?.trim() || null,
      })
      .returning()

    revalidatePath('/nutritionist/exchanges')
    return { success: true, data: inserted.id }
  } catch (err) {
    console.error('addExchangeFoodAction error:', err)
    return { success: false, error: 'Error al agregar el alimento' }
  }
}

export async function updateExchangeFoodAction(
  foodId: string,
  data: {
    food_name?: string
    portion_description?: string
    portion_grams?: number
    notes?: string
  }
): Promise<ActionResult<null>> {
  await requireRole(['nutritionist', 'super_admin'])

  if (!foodId) {
    return { success: false, error: 'ID de alimento requerido' }
  }

  try {
    const updateValues: Record<string, unknown> = {}
    if (data.food_name !== undefined) updateValues.food_name = data.food_name.trim()
    if (data.portion_description !== undefined)
      updateValues.portion_description = data.portion_description.trim()
    if (data.portion_grams !== undefined)
      updateValues.portion_grams =
        data.portion_grams != null ? String(data.portion_grams) : null
    if (data.notes !== undefined)
      updateValues.notes = data.notes?.trim() || null

    await db
      .update(exchangeFoods)
      .set(updateValues)
      .where(eq(exchangeFoods.id, foodId))

    revalidatePath('/nutritionist/exchanges')
    return { success: true, data: null }
  } catch (err) {
    console.error('updateExchangeFoodAction error:', err)
    return { success: false, error: 'Error al actualizar el alimento' }
  }
}

export async function deleteExchangeFoodAction(
  foodId: string
): Promise<ActionResult<null>> {
  await requireRole(['nutritionist', 'super_admin'])

  if (!foodId) {
    return { success: false, error: 'ID de alimento requerido' }
  }

  try {
    await db.delete(exchangeFoods).where(eq(exchangeFoods.id, foodId))
    revalidatePath('/nutritionist/exchanges')
    return { success: true, data: null }
  } catch (err) {
    console.error('deleteExchangeFoodAction error:', err)
    return { success: false, error: 'Error al eliminar el alimento' }
  }
}
