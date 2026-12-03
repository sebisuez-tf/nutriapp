'use client'

import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { loginSchema, type LoginInput } from '@/lib/validations/auth'
import { loginAction } from '@/lib/actions/auth'
import { toast } from 'sonner'
import Link from 'next/link'
import { Eye, EyeOff } from 'lucide-react'

export default function LoginPage() {
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [showPassword, setShowPassword] = useState(false)

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
  })

  async function onSubmit(data: LoginInput) {
    setIsSubmitting(true)
    const fd = new FormData()
    fd.set('email', data.email)
    fd.set('password', data.password)
    const result = await loginAction(fd)
    setIsSubmitting(false)
    if (!result.success) toast.error(result.error)
  }

  return (
    <div className="rounded-2xl border border-gray-200/80 bg-white px-8 py-8 shadow-[0_2px_20px_0_rgba(0,0,0,0.06)]">
      <h1 className="text-xl font-semibold text-gray-900">Bienvenida</h1>
      <p className="mt-1 mb-7 text-base text-gray-400">
        Iniciá sesión para continuar
      </p>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        <div className="space-y-1.5">
          <Label htmlFor="email" className="text-base font-medium text-gray-700">
            Email
          </Label>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            {...register('email')}
            placeholder="nombre@email.com"
            className="h-10 border-gray-200 bg-white text-base placeholder:text-gray-300 focus-visible:border-[#F97316] focus-visible:ring-[#F97316]/20"
          />
          {errors.email && (
            <p className="text-sm text-red-500">{errors.email.message}</p>
          )}
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <Label htmlFor="password" className="text-base font-medium text-gray-700">
              Contraseña
            </Label>
            <Link
              href="/forgot-password"
              className="text-sm text-[#F97316] hover:text-[#EA580C] transition-colors"
            >
              ¿Olvidaste tu contraseña?
            </Link>
          </div>
          <div className="relative">
            <Input
              id="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              {...register('password')}
              placeholder="••••••••"
              className="h-10 border-gray-200 bg-white pr-10 text-base placeholder:text-gray-300 focus-visible:border-[#F97316] focus-visible:ring-[#F97316]/20"
            />
            <button
              type="button"
              onClick={() => setShowPassword((s) => !s)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-300 hover:text-gray-500 transition-colors"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          {errors.password && (
            <p className="text-sm text-red-500">{errors.password.message}</p>
          )}
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="mt-1 h-10 w-full rounded-lg bg-[#F97316] text-base font-semibold text-white transition-colors hover:bg-[#EA580C] disabled:opacity-60"
        >
          {isSubmitting ? 'Ingresando...' : 'Ingresar'}
        </button>
      </form>

      <div className="mt-6 flex items-center gap-3">
        <div className="h-px flex-1 bg-gray-100" />
        <span className="text-sm text-gray-300">NutriApp</span>
        <div className="h-px flex-1 bg-gray-100" />
      </div>
    </div>
  )
}
