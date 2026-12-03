'use client'

import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { ArrowLeft } from 'lucide-react'

interface BackButtonProps {
  href?: string
  label?: string
}

export function BackButton({ href, label = 'Volver' }: BackButtonProps) {
  const router = useRouter()

  if (href) {
    return (
      <a href={href}>
        <Button variant="ghost" size="sm" className="gap-1.5 text-gray-600 hover:text-gray-900">
          <ArrowLeft className="h-4 w-4" />
          {label}
        </Button>
      </a>
    )
  }

  return (
    <Button
      variant="ghost"
      size="sm"
      className="gap-1.5 text-gray-600 hover:text-gray-900"
      onClick={() => router.back()}
    >
      <ArrowLeft className="h-4 w-4" />
      {label}
    </Button>
  )
}
