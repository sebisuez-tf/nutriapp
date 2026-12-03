import { requireRole } from '@/lib/actions/auth'
import { NutritionistSidebar } from '@/components/nutritionist/NutritionistSidebar'
import { getBranding } from '@/lib/utils/branding'

export default async function NutritionistLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const current = await requireRole(['nutritionist', 'super_admin', 'coordinator'])

  const branding = getBranding({
    logo_url: current.nutritionist?.logo_url ?? null,
    primary_color: current.nutritionist?.primary_color ?? '#F97316',
    secondary_color: current.nutritionist?.secondary_color ?? '#EA580C',
    accent_color: current.nutritionist?.accent_color ?? '#FED7AA',
    business_name: current.nutritionist?.business_name ?? current.profile.full_name,
  })

  return (
    <div className="flex h-screen overflow-hidden bg-[#FAFAFA]">
      <NutritionistSidebar
        nutritionistName={current.profile.full_name}
        branding={branding}
      />
      <main className="flex flex-1 flex-col overflow-y-auto">
        {/* On mobile, the sidebar becomes a fixed top bar (h-14), so we offset the content */}
        <div className="flex-1 pt-14 md:pt-0 p-4 md:p-8">{children}</div>
      </main>
    </div>
  )
}
