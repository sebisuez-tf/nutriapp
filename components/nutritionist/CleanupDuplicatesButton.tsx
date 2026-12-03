'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { cleanupDuplicatePatientsAction } from '@/lib/actions/patients'
import { toast } from 'sonner'
import { Trash2 } from 'lucide-react'

export function CleanupDuplicatesButton() {
  const [running, setRunning] = useState(false)

  async function handleCleanup() {
    if (running) return
    setRunning(true)
    try {
      const result = await cleanupDuplicatePatientsAction()
      if (result.success) {
        if (result.data!.deleted === 0) {
          toast.info('No se encontraron duplicados')
        } else {
          toast.success(`Se eliminaron ${result.data!.deleted} paciente${result.data!.deleted !== 1 ? 's' : ''} duplicado${result.data!.deleted !== 1 ? 's' : ''}`)
        }
      } else {
        toast.error(result.error)
      }
    } catch {
      toast.error('Error al limpiar duplicados')
    } finally {
      setRunning(false)
    }
  }

  return (
    <Button
      variant="ghost"
      size="sm"
      onClick={handleCleanup}
      disabled={running}
      className="text-red-600 hover:text-red-700 hover:bg-red-50"
    >
      <Trash2 className="mr-1.5 h-4 w-4" />
      {running ? 'Limpiando...' : 'Limpiar duplicados'}
    </Button>
  )
}
