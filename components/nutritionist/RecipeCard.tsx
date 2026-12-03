import Link from 'next/link'
import { ChefHat, Clock, Users, Flame, Globe } from 'lucide-react'

interface RecipeCardProps {
  id: string
  title: string
  description?: string | null
  category?: string | null
  prep_time_minutes?: number | null
  cook_time_minutes?: number | null
  servings?: number | null
  calories_per_serving?: string | null
  tags?: string[] | null
  is_public: boolean
}

const CATEGORY_CONFIG: Record<string, { label: string; className: string }> = {
  desayuno: {
    label: 'Desayuno',
    className: 'bg-blue-50 text-blue-600 border border-blue-200',
  },
  almuerzo: {
    label: 'Almuerzo',
    className: 'bg-green-50 text-green-600 border border-green-200',
  },
  cena: {
    label: 'Cena',
    className: 'bg-purple-50 text-purple-600 border border-purple-200',
  },
  merienda: {
    label: 'Merienda',
    className: 'bg-yellow-50 text-yellow-600 border border-yellow-200',
  },
  colacion: {
    label: 'Colación',
    className: 'bg-orange-50 text-orange-600 border border-orange-200',
  },
}

export function RecipeCard({
  id,
  title,
  description,
  category,
  prep_time_minutes,
  cook_time_minutes,
  servings,
  calories_per_serving,
  is_public,
}: RecipeCardProps) {
  const totalTime =
    (prep_time_minutes ?? 0) + (cook_time_minutes ?? 0)
  const categoryConfig = category ? CATEGORY_CONFIG[category.toLowerCase()] : null

  return (
    <Link href={`/nutritionist/recipes/${id}`} className="block">
      <div className="flex flex-col rounded-xl border border-gray-200/80 bg-white shadow-[0_1px_4px_0_rgba(0,0,0,0.04)] hover:shadow-md transition-all cursor-pointer overflow-hidden h-full">
        {/* Colored header with icon */}
        <div className="relative flex items-center justify-center bg-orange-50" style={{ height: 120 }}>
          <ChefHat className="h-12 w-12 text-orange-200" />

          {/* Category badge — top-left */}
          {categoryConfig && (
            <span
              className={`absolute left-3 top-3 rounded-full px-2 py-0.5 text-xs font-medium ${categoryConfig.className}`}
            >
              {categoryConfig.label}
            </span>
          )}

          {/* Public badge — top-right */}
          {is_public && (
            <span className="absolute right-3 top-3 flex items-center justify-center rounded-full bg-white/80 p-1 shadow-sm">
              <Globe className="h-3.5 w-3.5 text-gray-400" />
            </span>
          )}
        </div>

        {/* Body */}
        <div className="flex flex-1 flex-col p-4">
          <p className="font-semibold text-gray-900 leading-snug line-clamp-2">{title}</p>
          {description && (
            <p className="mt-1 text-sm text-gray-500 line-clamp-2 leading-relaxed">
              {description}
            </p>
          )}

          {/* Footer stats */}
          <div className="mt-auto flex items-center gap-3 pt-3 text-xs text-gray-400">
            {totalTime > 0 && (
              <span className="flex items-center gap-1">
                <Clock className="h-3.5 w-3.5" />
                {totalTime} min
              </span>
            )}
            {servings != null && (
              <span className="flex items-center gap-1">
                <Users className="h-3.5 w-3.5" />
                {servings}
              </span>
            )}
            {calories_per_serving && (
              <span className="flex items-center gap-1">
                <Flame className="h-3.5 w-3.5" />
                {calories_per_serving} kcal
              </span>
            )}
          </div>
        </div>
      </div>
    </Link>
  )
}
