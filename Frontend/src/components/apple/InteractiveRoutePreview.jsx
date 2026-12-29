import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { cn } from '@/lib/utils'

export default function InteractiveRoutePreview({
  origin = 'Connaught Place',
  destination = 'IGI Airport T3',
  tone = 'light',
  eta = '24 min',
  distance = '14.2 km',
  className,
}) {
  const isDark = tone === 'dark'
  const [pulseKey, setPulseKey] = useState(0)

  useEffect(() => {
    setPulseKey((k) => k + 1)
  }, [origin, destination])

  return (
    <div
      className={cn(
        'overflow-hidden rounded-[18px] border p-4 transition-colors duration-300',
        isDark ? 'bg-[#1c1c1e] border-white/[0.1] text-white' : 'bg-[#f5f5f7] border-[#e0e0e0] text-[#1d1d1f]',
        className
      )}
    >
      <svg
        viewBox="0 0 420 185"
        fill="none"
        className="h-[170px] w-full sm:h-[185px]"
        aria-label={`Route preview from ${origin} to ${destination}`}
      >
        <g stroke={isDark ? 'rgba(255,255,255,0.06)' : 'rgba(29,29,31,0.06)'} strokeWidth="1">
          <path d="M0 42 H420 M0 94 H420 M0 146 H420" />
          <path d="M60 0 V185 M140 0 V185 M220 0 V185 M300 0 V185 M380 0 V185" />
        </g>

        <motion.path
          key={pulseKey}
          d="M54 138 C128 138 148 76 220 80 C292 84 302 46 364 46"
          stroke={isDark ? '#2997ff' : '#0066cc'}
          strokeWidth="3"
          strokeLinecap="round"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 0.9, ease: [0.25, 0.1, 0.25, 1] }}
        />

        <circle cx="54" cy="138" r="10" fill={isDark ? '#2997ff' : '#0066cc'} fillOpacity="0.18">
          <animate attributeName="r" values="7;15;7" dur="2.6s" repeatCount="indefinite" />
          <animate attributeName="opacity" values="0.7;0.1;0.7" dur="2.6s" repeatCount="indefinite" />
        </circle>
        <circle cx="54" cy="138" r="5.5" fill={isDark ? '#2997ff' : '#0066cc'} stroke="#ffffff" strokeWidth="2.5" />

        <rect x="357" y="39" width="13" height="13" rx="3.5" fill={isDark ? '#ffffff' : '#1d1d1f'} />

        <g>
          <circle r="7.5" fill={isDark ? '#ffffff' : '#1d1d1f'} stroke={isDark ? '#2997ff' : '#0066cc'} strokeWidth="2" />
          <animateMotion
            dur="5.4s"
            repeatCount="indefinite"
            rotate="auto"
            path="M54 138 C128 138 148 76 220 80 C292 84 302 46 364 46"
          />
        </g>
      </svg>

      <div
        className={cn(
          'mt-2 flex flex-wrap items-center justify-between gap-2 border-t pt-3 text-[13px] transition-colors duration-300',
          isDark ? 'border-white/[0.1] text-[#cccccc]' : 'border-[#e0e0e0] text-[#333333]'
        )}
      >
        <span className="truncate font-medium">
          {origin} → {destination}
        </span>
        <span className="font-mono text-[12px] font-medium tabular">
          {distance} · {eta}
        </span>
      </div>
    </div>
  )
}
