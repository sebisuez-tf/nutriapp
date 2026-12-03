import { db } from '@/lib/db'
import {
  recipes,
  recipeIngredients,
  recipeExchanges,
  exchangeGroups,
} from '@/lib/db/schema'
import { eq, and, asc, desc } from 'drizzle-orm'

// ─── Get all recipes for a nutritionist (list view) ──────────────────────────

export async function getRecipesByNutritionistId(nutritionistId: string) {
  return db
    .select({
      id: recipes.id,
      title: recipes.title,
      description: recipes.description,
      category: recipes.category,
      prep_time_minutes: recipes.prep_time_minutes,
      cook_time_minutes: recipes.cook_time_minutes,
      servings: recipes.servings,
      calories_per_serving: recipes.calories_per_serving,
      protein_per_serving: recipes.protein_per_serving,
      carbs_per_serving: recipes.carbs_per_serving,
      fat_per_serving: recipes.fat_per_serving,
      image_url: recipes.image_url,
      tags: recipes.tags,
      is_public: recipes.is_public,
      created_at: recipes.created_at,
    })
    .from(recipes)
    .where(eq(recipes.nutritionist_id, nutritionistId))
    .orderBy(desc(recipes.created_at))
}

// ─── Get single recipe with ingredients and exchanges ─────────────────────────

export async function getRecipeById(recipeId: string, nutritionistId: string) {
  const recipeRows = await db
    .select()
    .from(recipes)
    .where(and(eq(recipes.id, recipeId), eq(recipes.nutritionist_id, nutritionistId)))
    .limit(1)

  if (!recipeRows[0]) return null

  const [ingredients, exchangeRows] = await Promise.all([
    db
      .select()
      .from(recipeIngredients)
      .where(eq(recipeIngredients.recipe_id, recipeId))
      .orderBy(asc(recipeIngredients.sort_order)),

    db
      .select({
        id: recipeExchanges.id,
        group_code: recipeExchanges.group_code,
        exchange_count: recipeExchanges.exchange_count,
        sort_order: recipeExchanges.sort_order,
        group_name: exchangeGroups.name,
        group_kcal: exchangeGroups.kcal,
      })
      .from(recipeExchanges)
      .leftJoin(exchangeGroups, eq(recipeExchanges.group_code, exchangeGroups.code))
      .where(eq(recipeExchanges.recipe_id, recipeId))
      .orderBy(asc(recipeExchanges.sort_order)),
  ])

  return {
    recipe: recipeRows[0],
    ingredients,
    exchanges: exchangeRows,
  }
}

// ─── Get a single public recipe (patient-safe — checks is_public) ─────────────

export async function getPublicRecipeById(recipeId: string, nutritionistId: string) {
  const recipeRows = await db
    .select()
    .from(recipes)
    .where(
      and(
        eq(recipes.id, recipeId),
        eq(recipes.nutritionist_id, nutritionistId),
        eq(recipes.is_public, true)
      )
    )
    .limit(1)

  if (!recipeRows[0]) return null

  const [ingredients, exchangeRows] = await Promise.all([
    db
      .select()
      .from(recipeIngredients)
      .where(eq(recipeIngredients.recipe_id, recipeId))
      .orderBy(asc(recipeIngredients.sort_order)),

    db
      .select({
        id: recipeExchanges.id,
        group_code: recipeExchanges.group_code,
        exchange_count: recipeExchanges.exchange_count,
        sort_order: recipeExchanges.sort_order,
        group_name: exchangeGroups.name,
        group_kcal: exchangeGroups.kcal,
      })
      .from(recipeExchanges)
      .leftJoin(exchangeGroups, eq(recipeExchanges.group_code, exchangeGroups.code))
      .where(eq(recipeExchanges.recipe_id, recipeId))
      .orderBy(asc(recipeExchanges.sort_order)),
  ])

  return {
    recipe: recipeRows[0],
    ingredients,
    exchanges: exchangeRows,
  }
}

// ─── Get public recipes for a patient (by nutritionist_id) ───────────────────

export async function getPublicRecipesByNutritionistId(nutritionistId: string) {
  return db
    .select({
      id: recipes.id,
      title: recipes.title,
      description: recipes.description,
      category: recipes.category,
      prep_time_minutes: recipes.prep_time_minutes,
      cook_time_minutes: recipes.cook_time_minutes,
      servings: recipes.servings,
      calories_per_serving: recipes.calories_per_serving,
      protein_per_serving: recipes.protein_per_serving,
      carbs_per_serving: recipes.carbs_per_serving,
      fat_per_serving: recipes.fat_per_serving,
      image_url: recipes.image_url,
      tags: recipes.tags,
      is_public: recipes.is_public,
      created_at: recipes.created_at,
    })
    .from(recipes)
    .where(and(eq(recipes.nutritionist_id, nutritionistId), eq(recipes.is_public, true)))
    .orderBy(desc(recipes.created_at))
}
