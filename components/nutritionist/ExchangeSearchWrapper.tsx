'use client'

import { useState } from 'react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { ExchangeGroupPanel } from './ExchangeGroupPanel'
import { Search, X } from 'lucide-react'

interface FoodRow {
  id: string
  food_name: string
  portion_description: string
  portion_grams: string | null
  notes: string | null
}

interface GroupData {
  id: string
  code: string
  name: string
  carbs_g: string
  protein_g: string
  fat_g: string
  kcal: string
  foods: FoodRow[]
}

interface ExchangeSearchWrapperProps {
  groups: GroupData[]
}

export function ExchangeSearchWrapper({ groups }: ExchangeSearchWrapperProps) {
  const [searchQuery, setSearchQuery] = useState('')

  const q = searchQuery.toLowerCase().trim()

  // Count matching foods across all groups
  const matchingFoodsCount = q
    ? groups.reduce((count, group) => {
        return (
          count +
          group.foods.filter(
            (f) =>
              f.food_name.toLowerCase().includes(q) ||
              f.portion_description.toLowerCase().includes(q) ||
              (f.notes ?? '').toLowerCase().includes(q)
          ).length
        )
      }, 0)
    : null

  // When searching, only show tabs that have matching foods
  const visibleGroups = q
    ? groups.filter((g) =>
        g.foods.some(
          (f) =>
            f.food_name.toLowerCase().includes(q) ||
            f.portion_description.toLowerCase().includes(q) ||
            (f.notes ?? '').toLowerCase().includes(q)
        )
      )
    : groups

  const defaultTab = visibleGroups[0]?.id ?? groups[0]?.id ?? ''

  return (
    <div className="space-y-4">
      {/* Search bar */}
      <div className="flex items-center gap-2">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <Input
            placeholder="Buscar alimento…"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9 pr-9"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
              aria-label="Limpiar búsqueda"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
        {matchingFoodsCount !== null && (
          <p className="text-base text-gray-500">
            <span className="font-semibold text-gray-700">{matchingFoodsCount}</span>{' '}
            {matchingFoodsCount === 1 ? 'alimento encontrado' : 'alimentos encontrados'}
          </p>
        )}
      </div>

      {/* Tabs */}
      {visibleGroups.length === 0 ? (
        <div className="rounded-lg border-2 border-dashed border-gray-200 py-12 text-center">
          <p className="text-base text-gray-400">Sin resultados para &ldquo;{searchQuery}&rdquo;</p>
          <Button
            variant="ghost"
            size="sm"
            className="mt-2 text-green-600"
            onClick={() => setSearchQuery('')}
          >
            Limpiar búsqueda
          </Button>
        </div>
      ) : (
        <Tabs defaultValue={defaultTab} key={defaultTab}>
          <div className="overflow-x-auto pb-1">
            <TabsList className="inline-flex h-auto flex-wrap gap-1 bg-gray-100 p-1 rounded-lg min-w-max">
              {visibleGroups.map((group) => (
                <TabsTrigger
                  key={group.id}
                  value={group.id}
                  className="whitespace-nowrap text-sm sm:text-sm px-3 py-1.5 data-[state=active]:bg-white data-[state=active]:text-green-700 data-[state=active]:font-semibold data-[state=active]:shadow-sm"
                >
                  <span className="font-mono text-sm text-gray-400 mr-1">{group.code}</span>
                  {group.name}
                </TabsTrigger>
              ))}
            </TabsList>
          </div>

          {visibleGroups.map((group) => (
            <TabsContent key={group.id} value={group.id} className="mt-4">
              <ExchangeGroupPanel group={group} searchQuery={searchQuery} />
            </TabsContent>
          ))}
        </Tabs>
      )}
    </div>
  )
}
