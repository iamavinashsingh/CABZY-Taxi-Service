import { useId } from 'react'
import { cn } from '@/lib/utils'

/**
 * Refined Apple/Polestar-grade Cabzy brand mark:
 * Sculpted anodized squircle framing two sweeping highway-arc ribbons
 * forming an aerodynamic "C" with an optical Action-Blue navigation spark.
 */
export function CabzyMark({ className, tone = 'dark', animate = false }) {
  const uid = useId().replace(/:/g, '')
  const isLight = tone === 'light'

  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className={cn('h-9 w-9 shrink-0', className)}
    >
      <defs>
        <linearGradient id={`cz-bg-${uid}`} x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
          {isLight ? (
            <>
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="100%" stopColor="#ECEEF2" />
            </>
          ) : (
            <>
              <stop offset="0%" stopColor="#2A2D34" />
              <stop offset="52%" stopColor="#121316" />
              <stop offset="100%" stopColor="#000000" />
            </>
          )}
        </linearGradient>
        <linearGradient id={`cz-rim-${uid}`} x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={isLight ? '#FFFFFF' : '#FFFFFF'} stopOpacity={isLight ? '0.95' : '0.42'} />
          <stop offset="48%" stopColor={isLight ? '#000000' : '#FFFFFF'} stopOpacity={isLight ? '0.08' : '0.07'} />
          <stop offset="100%" stopColor={isLight ? '#0066CC' : '#2997FF'} stopOpacity="0.34" />
        </linearGradient>
        <linearGradient id={`cz-arc-${uid}`} x1="12" y1="14" x2="50" y2="52" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={isLight ? '#1D1D1F' : '#FFFFFF'} />
          <stop offset="100%" stopColor={isLight ? '#3A3A3F' : '#C8CDD6'} />
        </linearGradient>
      </defs>

      <rect width="64" height="64" rx="16" fill={`url(#cz-bg-${uid})`} />
      <rect
        x="0.75"
        y="0.75"
        width="62.5"
        height="62.5"
        rx="15.25"
        stroke={`url(#cz-rim-${uid})`}
        strokeWidth="1.5"
      />

      {/* Primary sweeping road-C ribbon */}
      <path
        d="M46.5 20.5C42.9 16.5 37.7 14 32 14C21.5 14 13 22.06 13 32C13 41.94 21.5 50 32 50C38.6 50 44.3 46.8 47.8 41.8"
        stroke={`url(#cz-arc-${uid})`}
        strokeWidth="5.2"
        strokeLinecap="round"
      />
      {/* Inner lane arc */}
      <path
        d="M40.5 25.5C38.4 23.3 35.4 22 32 22C26.2 22 21.5 26.48 21.5 32C21.5 37.52 26.2 42 32 42C36 42 39.5 40 41.3 37"
        stroke={isLight ? '#1D1D1F' : '#FFFFFF'}
        strokeOpacity={isLight ? '0.25' : '0.36'}
        strokeWidth="3"
        strokeLinecap="round"
      />
      {/* Optical navigation spark */}
      <path
        d="M34 31L50 24L43.5 31L47.5 35.5L34 31Z"
        fill={isLight ? '#0066CC' : '#2997FF'}
        className={animate ? 'beacon-glow' : undefined}
      />
    </svg>
  )
}

export function CabzyLogo({
  tone = 'dark',
  size = 'md',
  showMark = true,
  animate = false,
  subtitle,
  className,
}) {
  const isLightSurface = tone === 'light'
  const sizeMap = {
    sm: { mark: 'h-7 w-7', text: 'text-[17px]' },
    md: { mark: 'h-8 w-8', text: 'text-[19px]' },
    lg: { mark: 'h-11 w-11', text: 'text-[24px]' },
  }
  const s = sizeMap[size] || sizeMap.md

  return (
    <span className={cn('inline-flex items-center gap-2.5 select-none', className)}>
      {showMark && (
        <CabzyMark
          tone={isLightSurface ? 'dark' : 'dark'}
          animate={animate}
          className={cn(s.mark, 'shadow-[0_4px_14px_rgba(0,0,0,0.22)]')}
        />
      )}
      <span className="flex flex-col leading-none">
        <span
          className={cn(
            'font-display font-semibold tracking-[-0.035em]',
            s.text,
            isLightSurface ? 'text-ink' : 'text-white'
          )}
        >
          Cabzy
        </span>
        {subtitle && (
          <span
            className={cn(
              'mt-0.5 text-[10px] font-semibold uppercase tracking-[0.14em]',
              isLightSurface ? 'text-mineral-500' : 'text-white/50'
            )}
          >
            {subtitle}
          </span>
        )}
      </span>
    </span>
  )
}
