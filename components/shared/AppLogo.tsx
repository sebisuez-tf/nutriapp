import { cn } from '@/lib/utils'

interface AppLogoProps {
  size?: 'sm' | 'md' | 'lg'
  showText?: boolean
  className?: string
}

const sizeConfig = {
  sm: { boxSize: 'h-7 w-7', iconSize: 'text-sm',  text: 'text-base',  gap: 'gap-2' },
  md: { boxSize: 'h-9 w-9', iconSize: 'text-base', text: 'text-xl',   gap: 'gap-2.5' },
  lg: { boxSize: 'h-12 w-12', iconSize: 'text-xl', text: 'text-3xl',  gap: 'gap-3' },
}

export function AppLogo({ size = 'md', showText = true, className }: AppLogoProps) {
  const config = sizeConfig[size]

  return (
    <div className={cn('flex items-center', config.gap, className)}>
      <div
        className={cn(
          'flex shrink-0 items-center justify-center rounded-xl bg-[#F97316]',
          config.boxSize
        )}
      >
        <span className={cn('font-bold text-white', config.iconSize)}>N</span>
      </div>
      {showText && (
        <span className={cn('font-bold tracking-tight text-gray-900', config.text)}>
          NutriApp
        </span>
      )}
    </div>
  )
}
