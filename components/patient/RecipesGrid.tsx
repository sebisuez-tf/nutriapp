'use client'

import { useState } from 'react'
import Link from 'next/link'
import { ChefHat, Clock, Users } from 'lucide-react'
import { cn } from '@/lib/utils'

interface Recipe {
  id: string
  title: string
  description: string | null
  category: string | null
  prep_time_minutes: number | null
  cook_time_minutes: number | null
  servings: number | null
  calories_per_serving: string | null
  image_url: string | null
  is_public: boolean
}

interface RecipesGridProps {
  recipes: Recipe[]
}

export function RecipesGrid({ recipes }: RecipesGridProps) {
  const categories = Array.from(
    new Set(recipes.map((r) => r.category).filter(Boolean) as string[])
  ).sort()

  const [activeCategory, setActiveCategory] = useState<string | null>(null)

  const filtered =
    activeCategory === null
      ? recipes
      : recipes.filter((r) => r.category === activeCategory)

  return (
    <div className="space-y-4">
      {/* Category filter buttons */}
      {categories.length > 0 && (
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setActiveCategory(null)}
            className={cn(
              'rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors',
              activeCategory === null
                ? 'bg-gray-900 text-white'
                : 'bg-white border border-gray-200 text-gray-600 hover:border-gray-300 hover:bg-gray-50'
            )}
          >
            Todas
          </button>
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setActiveCategory(cat === activeCategory ? null : cat)}
              className={cn(
                'rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors',
                activeCategory === cat
                  ? 'bg-gray-900 text-white'
                  : 'bg-white border border-gray-200 text-gray-600 hover:border-gray-300 hover:bg-gray-50'
              )}
            >
              {cat}
            </button>
          ))}
        </div>
      )}

      {/* Recipe cards */}
      {filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-gray-200 bg-[#FAFAFA] p-10 text-center">
          <p className="text-sm text-gray-400">No hay recetas en esta categoría</p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {filtered.map((recipe) => {
            const totalTime =
              (recipe.prep_time_minutes ?? 0) + (recipe.cook_time_minutes ?? 0)

            return (
              <Link key={recipe.id} href={`/patient/recipes/${recipe.id}`}>
                <div className="group flex flex-col rounded-xl border border-gray-200 bg-white shadow-sm transition-all hover:border-gray-300 hover:shadow-md">
                  {/* Card image / placeholder */}
                  {recipe.image_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={recipe.image_url}
                      alt={recipe.title}
                      className="h-36 w-full rounded-t-xl object-cover"
                    />
                  ) : (
                    <div className="flex h-36 w-full items-center justify-center rounded-t-xl bg-gray-50">
                      <ChefHat className="h-10 w-10 text-gray-200" />
                    </div>
                  )}

                  <div className="flex flex-1 flex-col p-4">
                    {/* Category badge */}
                    {recipe.category && (
                      <span className="mb-2 inline-block self-start rounded-full bg-[#FED7AA]/60 px-2.5 py-0.5 text-xs font-medium text-[#EA580C]">
                        {recipe.category}
                      </span>
                    )}

                    <h3 className="font-semibold text-gray-900 group-hover:text-gray-700 leading-snug">
                      {recipe.title}
                    </h3>

                    {recipe.description && (
                      <p className="mt-1 line-clamp-2 text-sm text-gray-500">
                        {recipe.description}
                      </p>
                    )}

                    {/* Meta row */}
                    <div className="mt-3 flex items-center gap-4 text-sm text-gray-400">
                      {totalTime > 0 && (
                        <span className="flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5" />
                          {totalTime} min
                        </span>
                      )}
                      {recipe.servings && (
                        <span className="flex items-center gap-1">
                          <Users className="h-3.5 w-3.5" />
                          {recipe.servings} porc.
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </Link>
            )
          })}
        </div>
      )}
    </div>
  )
}
