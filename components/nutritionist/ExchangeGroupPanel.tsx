'use client'

import { useState, useTransition } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  addExchangeFoodAction,
  updateExchangeFoodAction,
  deleteExchangeFoodAction,
} from '@/lib/actions/exchanges'
import { Pencil, Trash2, Plus, X, Check } from 'lucide-react'

interface FoodRow {
  id: string
  food_name: string
  portion_description: string
  portion_grams: string | null
  notes: string | null
}

export interface ExchangeGroupPanelProps {
  group: {
    id: string
    code: string
    name: string
    carbs_g: string
    protein_g: string
    fat_g: string
    kcal: string
    foods: FoodRow[]
  }
  searchQuery?: string
}

interface EditState {
  food_name: string
  portion_description: string
  portion_grams: string
  notes: string
}

export function ExchangeGroupPanel({ group, searchQuery = '' }: ExchangeGroupPanelProps) {
  const [isPending, startTransition] = useTransition()
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editState, setEditState] = useState<EditState>({
    food_name: '',
    portion_description: '',
    portion_grams: '',
    notes: '',
  })
  const [showAddForm, setShowAddForm] = useState(false)
  const [addState, setAddState] = useState({
    food_name: '',
    portion_description: '',
    portion_grams: '',
    notes: '',
  })

  const q = searchQuery.toLowerCase().trim()
  const visibleFoods = q
    ? group.foods.filter(
        (f) =>
          f.food_name.toLowerCase().includes(q) ||
          f.portion_description.toLowerCase().includes(q) ||
          (f.notes ?? '').toLowerCase().includes(q)
      )
    : group.foods

  function startEdit(food: FoodRow) {
    setEditingId(food.id)
    setEditState({
      food_name: food.food_name,
      portion_description: food.portion_description,
      portion_grams: food.portion_grams ?? '',
      notes: food.notes ?? '',
    })
  }

  function cancelEdit() {
    setEditingId(null)
  }

  function handleSaveEdit(foodId: string) {
    startTransition(async () => {
      const result = await updateExchangeFoodAction(foodId, {
        food_name: editState.food_name,
        portion_description: editState.portion_description,
        portion_grams: editState.portion_grams
          ? parseFloat(editState.portion_grams)
          : undefined,
        notes: editState.notes || undefined,
      })
      if (result.success) {
        toast.success('Alimento actualizado')
        setEditingId(null)
      } else {
        toast.error(result.error)
      }
    })
  }

  function handleDelete(foodId: string, foodName: string) {
    if (!window.confirm(`¿Eliminar "${foodName}"?`)) return
    startTransition(async () => {
      const result = await deleteExchangeFoodAction(foodId)
      if (result.success) {
        toast.success('Alimento eliminado')
      } else {
        toast.error(result.error)
      }
    })
  }

  function handleAdd() {
    if (!addState.food_name.trim()) {
      toast.error('El nombre del alimento es requerido')
      return
    }
    if (!addState.portion_description.trim()) {
      toast.error('La descripción de la porción es requerida')
      return
    }
    startTransition(async () => {
      const result = await addExchangeFoodAction(group.id, {
        food_name: addState.food_name,
        portion_description: addState.portion_description,
        portion_grams: addState.portion_grams
          ? parseFloat(addState.portion_grams)
          : undefined,
        notes: addState.notes || undefined,
      })
      if (result.success) {
        toast.success('Alimento agregado')
        setAddState({ food_name: '', portion_description: '', portion_grams: '', notes: '' })
        setShowAddForm(false)
      } else {
        toast.error(result.error)
      }
    })
  }

  const carbsVal = parseFloat(group.carbs_g)
  const protVal = parseFloat(group.protein_g)
  const fatVal = parseFloat(group.fat_g)
  const kcalVal = parseFloat(group.kcal)

  return (
    <div className="space-y-4">
      {/* Composition card */}
      <div className="rounded-lg border border-[#F97316]/15 bg-[#FFF7ED] px-4 py-3">
        <p className="text-sm font-semibold uppercase tracking-wide text-[#EA580C] mb-1">
          Composición por 1 IC
        </p>
        <div className="flex flex-wrap gap-4 text-base text-[#EA580C]">
          <span>
            <span className="font-medium">HC:</span> {isNaN(carbsVal) ? '—' : carbsVal.toFixed(1)}g
          </span>
          <span>
            <span className="font-medium">PR:</span> {isNaN(protVal) ? '—' : protVal.toFixed(1)}g
          </span>
          <span>
            <span className="font-medium">GR:</span> {isNaN(fatVal) ? '—' : fatVal.toFixed(1)}g
          </span>
          <span>
            <span className="font-medium">Kcal:</span> {isNaN(kcalVal) ? '—' : kcalVal.toFixed(0)}
          </span>
        </div>
      </div>

      {/* Foods list */}
      {visibleFoods.length === 0 && !showAddForm ? (
        <div className="rounded-lg border-2 border-dashed border-gray-200 py-8 text-center">
          <p className="text-base text-gray-400">
            {q ? 'Sin resultados para esta búsqueda' : 'No hay alimentos en este grupo'}
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-lg border border-gray-200">
          <table className="w-full text-base">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-3 py-2 text-left font-medium text-gray-600">Alimento</th>
                <th className="px-3 py-2 text-left font-medium text-gray-600">Porción</th>
                <th className="px-3 py-2 text-left font-medium text-gray-600 hidden sm:table-cell">
                  g
                </th>
                <th className="px-3 py-2 text-left font-medium text-gray-600 hidden md:table-cell">
                  Notas
                </th>
                <th className="px-3 py-2 text-right font-medium text-gray-600">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 bg-white">
              {visibleFoods.map((food) =>
                editingId === food.id ? (
                  <tr key={food.id} className="bg-yellow-50">
                    <td className="px-3 py-2">
                      <Input
                        value={editState.food_name}
                        onChange={(e) =>
                          setEditState((s) => ({ ...s, food_name: e.target.value }))
                        }
                        className="h-7 text-base"
                        disabled={isPending}
                      />
                    </td>
                    <td className="px-3 py-2">
                      <Input
                        value={editState.portion_description}
                        onChange={(e) =>
                          setEditState((s) => ({ ...s, portion_description: e.target.value }))
                        }
                        className="h-7 text-base"
                        disabled={isPending}
                      />
                    </td>
                    <td className="px-3 py-2 hidden sm:table-cell">
                      <Input
                        value={editState.portion_grams}
                        onChange={(e) =>
                          setEditState((s) => ({ ...s, portion_grams: e.target.value }))
                        }
                        type="number"
                        className="h-7 w-20 text-base"
                        disabled={isPending}
                      />
                    </td>
                    <td className="px-3 py-2 hidden md:table-cell">
                      <Input
                        value={editState.notes}
                        onChange={(e) =>
                          setEditState((s) => ({ ...s, notes: e.target.value }))
                        }
                        className="h-7 text-base"
                        disabled={isPending}
                      />
                    </td>
                    <td className="px-3 py-2">
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          size="icon"
                          variant="ghost"
                          className="h-7 w-7 text-[#F97316] hover:text-[#EA580C]"
                          onClick={() => handleSaveEdit(food.id)}
                          disabled={isPending}
                          title="Guardar"
                        >
                          <Check className="h-4 w-4" />
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          className="h-7 w-7 text-gray-500 hover:text-gray-700"
                          onClick={cancelEdit}
                          disabled={isPending}
                          title="Cancelar"
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ) : (
                  <tr key={food.id} className="hover:bg-gray-50">
                    <td className="px-3 py-2 font-medium text-gray-800">{food.food_name}</td>
                    <td className="px-3 py-2 text-gray-600">{food.portion_description}</td>
                    <td className="px-3 py-2 text-gray-500 hidden sm:table-cell">
                      {food.portion_grams ? `${parseFloat(food.portion_grams).toFixed(0)}g` : '—'}
                    </td>
                    <td className="px-3 py-2 text-gray-400 hidden md:table-cell text-sm">
                      {food.notes ?? '—'}
                    </td>
                    <td className="px-3 py-2">
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          size="icon"
                          variant="ghost"
                          className="h-7 w-7 text-blue-500 hover:text-blue-700"
                          onClick={() => startEdit(food)}
                          disabled={isPending}
                          title="Editar"
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          className="h-7 w-7 text-red-400 hover:text-red-600"
                          onClick={() => handleDelete(food.id, food.food_name)}
                          disabled={isPending}
                          title="Eliminar"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                )
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Add food form */}
      {showAddForm ? (
        <div className="rounded-lg border border-[#F97316]/20 bg-[#FFF7ED] p-4 space-y-3">
          <p className="text-base font-semibold text-[#EA580C]">Agregar alimento</p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <Label className="text-sm text-gray-600">Alimento *</Label>
              <Input
                placeholder="Ej: Arroz blanco cocido"
                value={addState.food_name}
                onChange={(e) => setAddState((s) => ({ ...s, food_name: e.target.value }))}
                className="h-8 text-base"
                disabled={isPending}
              />
            </div>
            <div className="space-y-1">
              <Label className="text-sm text-gray-600">Porción *</Label>
              <Input
                placeholder="Ej: 1/3 taza"
                value={addState.portion_description}
                onChange={(e) =>
                  setAddState((s) => ({ ...s, portion_description: e.target.value }))
                }
                className="h-8 text-base"
                disabled={isPending}
              />
            </div>
            <div className="space-y-1">
              <Label className="text-sm text-gray-600">Gramos (opcional)</Label>
              <Input
                placeholder="Ej: 50"
                type="number"
                value={addState.portion_grams}
                onChange={(e) => setAddState((s) => ({ ...s, portion_grams: e.target.value }))}
                className="h-8 text-base"
                disabled={isPending}
              />
            </div>
            <div className="space-y-1">
              <Label className="text-sm text-gray-600">Notas (opcional)</Label>
              <Input
                placeholder="Observaciones"
                value={addState.notes}
                onChange={(e) => setAddState((s) => ({ ...s, notes: e.target.value }))}
                className="h-8 text-base"
                disabled={isPending}
              />
            </div>
          </div>
          <div className="flex gap-2">
            <Button
              size="sm"
              className="bg-[#F97316] hover:bg-[#EA580C] text-white"
              onClick={handleAdd}
              disabled={isPending}
            >
              {isPending ? 'Guardando…' : 'Agregar'}
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                setShowAddForm(false)
                setAddState({ food_name: '', portion_description: '', portion_grams: '', notes: '' })
              }}
              disabled={isPending}
            >
              Cancelar
            </Button>
          </div>
        </div>
      ) : (
        <Button
          size="sm"
          variant="outline"
          className="gap-1.5 border-[#F97316]/30 text-[#F97316] hover:bg-[#FFF7ED]"
          onClick={() => setShowAddForm(true)}
          disabled={isPending}
        >
          <Plus className="h-4 w-4" />
          Agregar alimento
        </Button>
      )}
    </div>
  )
}
