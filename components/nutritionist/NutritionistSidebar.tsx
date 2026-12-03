'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useState } from 'react'
import {
  LayoutDashboard,
  Users,
  FileText,
  Scale,
  Calendar,
  Settings,
  LogOut,
  Utensils,
  ChefHat,
  Menu,
  X,
} from 'lucide-react'
import { cn, getInitials } from '@/lib/utils'
import { logoutAction } from '@/lib/actions/auth'
import type { NutritionistBranding } from '@/types'
import Image from 'next/image'
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet'

interface NutritionistSidebarProps {
  nutritionistName: string
  branding: NutritionistBranding
  unreadCount?: number
}

const navItems = [
  { href: '/nutritionist/dashboard',          label: 'Dashboard',      icon: LayoutDashboard },
  { href: '/nutritionist/patients',            label: 'Pacientes',      icon: Users },
  { href: '/nutritionist/anthropometry',       label: 'Antropometría',  icon: Scale },
  { href: '/nutritionist/plans',               label: 'Planes',         icon: FileText },
  { href: '/nutritionist/exchanges',           label: 'Intercambios',   icon: Utensils },
  { href: '/nutritionist/recipes',             label: 'Recetas',        icon: ChefHat },
  { href: '/nutritionist/appointments',        label: 'Turnos',         icon: Calendar },
  { href: '/nutritionist/settings/branding',  label: 'Configuración',  icon: Settings },
]

function SidebarContent({
  nutritionistName,
  branding,
  onNavigate,
}: {
  nutritionistName: string
  branding: NutritionistBranding
  onNavigate?: () => void
}) {
  const pathname = usePathname()

  return (
    <div className="flex h-full flex-col bg-[#111] text-white">
      {/* Brand Header */}
      <div className="flex h-16 items-center gap-3 border-b border-white/[0.06] px-4">
        {branding.logo_url ? (
          <div className="h-8 w-8 shrink-0 overflow-hidden rounded-lg">
            <Image
              src={branding.logo_url}
              alt={branding.business_name}
              width={32}
              height={32}
              className="h-full w-full object-cover"
            />
          </div>
        ) : (
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#F97316] text-sm font-bold text-white">
            {getInitials(branding.business_name || nutritionistName)}
          </div>
        )}
        <div className="min-w-0 flex-1">
          <p className="truncate text-base font-semibold text-white/90">
            {branding.business_name || nutritionistName}
          </p>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex flex-1 flex-col gap-0.5 overflow-y-auto p-3 pt-4">
        {navItems.map((item) => {
          const Icon = item.icon
          const isActive =
            pathname === item.href || pathname.startsWith(item.href + '/')

          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onNavigate}
              className={cn(
                'flex items-center gap-3 rounded-lg px-3 py-2 text-base font-medium transition-all duration-150',
                isActive
                  ? 'bg-[#F97316]/10 text-[#F97316]'
                  : 'text-white/40 hover:bg-white/[0.05] hover:text-white/80'
              )}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{item.label}</span>
              {isActive && (
                <span className="ml-auto h-1.5 w-1.5 rounded-full bg-[#F97316]" />
              )}
            </Link>
          )
        })}
      </nav>

      {/* Logout */}
      <div className="border-t border-white/[0.06] p-3">
        <form action={logoutAction}>
          <button
            type="submit"
            className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-base font-medium text-white/30 transition-all hover:bg-white/[0.05] hover:text-white/60"
          >
            <LogOut className="h-4 w-4" />
            <span>Cerrar sesión</span>
          </button>
        </form>
      </div>
    </div>
  )
}

export function NutritionistSidebar({
  nutritionistName,
  branding,
}: NutritionistSidebarProps) {
  const [mobileOpen, setMobileOpen] = useState(false)

  return (
    <>
      {/* ── Desktop sidebar (hidden on mobile) ─────────────────────────────── */}
      <aside className="hidden md:flex h-full w-60 shrink-0 flex-col">
        <SidebarContent nutritionistName={nutritionistName} branding={branding} />
      </aside>

      {/* ── Mobile top bar (hidden on desktop) ─────────────────────────────── */}
      <header className="md:hidden fixed top-0 left-0 right-0 z-40 flex h-14 items-center gap-3 bg-[#111] px-4 shadow-md">
        <button
          onClick={() => setMobileOpen(true)}
          className="flex h-9 w-9 items-center justify-center rounded-lg text-white/60 hover:bg-white/10 hover:text-white transition-colors"
          aria-label="Abrir menú"
        >
          <Menu className="h-5 w-5" />
        </button>

        {branding.logo_url ? (
          <div className="h-7 w-7 overflow-hidden rounded-lg">
            <Image
              src={branding.logo_url}
              alt={branding.business_name}
              width={28}
              height={28}
              className="h-full w-full object-cover"
            />
          </div>
        ) : (
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#F97316] text-xs font-bold text-white">
            {getInitials(branding.business_name || nutritionistName)}
          </div>
        )}
        <span className="text-base font-semibold text-white/90 truncate">
          {branding.business_name || nutritionistName}
        </span>
      </header>

      {/* ── Mobile drawer ──────────────────────────────────────────────────── */}
      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent side="left" className="w-72 p-0 border-0 bg-[#111]">
          <SheetTitle className="sr-only">Menú de navegación</SheetTitle>
          <SidebarContent
            nutritionistName={nutritionistName}
            branding={branding}
            onNavigate={() => setMobileOpen(false)}
          />
        </SheetContent>
      </Sheet>
    </>
  )
}
