import { cn } from '@/lib/utils'

function HairlineTaxi({ stroke, opacity = 1 }) {
  return (
    <g
      fill="none"
      stroke={stroke}
      strokeWidth="1.25"
      strokeLinecap="round"
      strokeLinejoin="round"
      opacity={opacity}
    >
      {/* Trailing slipstream lines */}
      <line x1="-38" y1="14" x2="-12" y2="14" strokeOpacity="0.45" />
      <line x1="-26" y1="21" x2="-8" y2="21" strokeOpacity="0.3" />
      <line x1="-46" y1="27" x2="-18" y2="27" strokeOpacity="0.22" />
      {/* Tiny minimalist roof dome */}
      <rect x="33" y="4" width="14" height="3.5" rx="1.75" />
      {/* Sedan outline */}
      <path d="M4 25V20.5C4 18.2 5.6 16.5 7.9 16.1L16.5 14.5L26 8.2C27.4 7.3 29.1 6.8 30.8 6.8H51.5C53.6 6.8 55.6 7.5 57.2 8.8L64.8 14.8L75.2 16.2C77.9 16.6 80 18.8 80 21.6V25C80 26.4 78.9 27.5 77.5 27.5H6.5C5.1 27.5 4 26.4 4 25Z" />
      {/* Window line */}
      <path d="M22.5 14.6L28.5 10.2C29.3 9.6 30.3 9.3 31.3 9.3H41.5V14.6H22.5Z" strokeOpacity="0.55" />
      <path d="M44.5 9.3H51C52.4 9.3 53.7 9.8 54.8 10.7L59.4 14.6H44.5V9.3Z" strokeOpacity="0.55" />
      {/* Hairline spinning wheels */}
      <g className="ambient-wheel">
        <circle cx="20" cy="27.5" r="5.6" fill="none" />
        <line x1="20" y1="23.2" x2="20" y2="31.8" strokeOpacity="0.55" />
        <line x1="15.7" y1="27.5" x2="24.3" y2="27.5" strokeOpacity="0.55" />
      </g>
      <g className="ambient-wheel">
        <circle cx="64" cy="27.5" r="5.6" fill="none" />
        <line x1="64" y1="23.2" x2="64" y2="31.8" strokeOpacity="0.55" />
        <line x1="59.7" y1="27.5" x2="68.3" y2="27.5" strokeOpacity="0.55" />
      </g>
    </g>
  )
}

/**
 * Whisper-quiet muted-gray vector atmosphere for AuthPortal:
 * slow aerodynamic wind ribbons, faint hairline street lanes,
 * and unhurried outline taxi silhouettes that sit softly behind the UI.
 */
export default function AmbientTaxiCanvas({ tone = 'light', className }) {
  const isDark = tone === 'dark'
  const stroke = isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(110, 110, 115, 0.14)'
  const windStrong = isDark ? 'rgba(255, 255, 255, 0.075)' : 'rgba(110, 110, 115, 0.13)'
  const windSoft = isDark ? 'rgba(255, 255, 255, 0.045)' : 'rgba(110, 110, 115, 0.085)'

  return (
    <div
      aria-hidden="true"
      className={cn(
        'pointer-events-none fixed inset-0 z-0 overflow-hidden select-none',
        className
      )}
    >
      <svg
        viewBox="0 0 1440 900"
        fill="none"
        preserveAspectRatio="xMidYMid slice"
        className="h-full w-full"
      >
        {/* Soft horizontal wind ribbons drifting across upper & mid space */}
        <g strokeLinecap="round">
          <path
            d="M-120 155 C200 130 420 185 760 150 C1060 120 1260 175 1560 145"
            stroke={windSoft}
            strokeWidth="1.25"
            strokeDasharray="110 180 60 220"
            className="wind-flow-slow"
          />
          <path
            d="M-140 275 C180 300 460 245 810 275 C1120 300 1310 250 1580 270"
            stroke={windStrong}
            strokeWidth="1.1"
            strokeDasharray="140 200 80 180"
            className="wind-flow-med"
          />
          <path
            d="M-100 420 C260 390 540 445 920 412 C1190 388 1340 430 1560 415"
            stroke={windSoft}
            strokeWidth="1"
            strokeDasharray="90 210 120 260"
            className="wind-flow-slower"
          />
          <path
            d="M-120 570 C240 595 520 548 890 572 C1180 592 1350 555 1560 568"
            stroke={windSoft}
            strokeWidth="1.15"
            strokeDasharray="130 220 70 200"
            className="wind-flow-med"
          />
          <path
            d="M-140 690 C220 672 520 712 880 688 C1180 668 1360 702 1580 684"
            stroke={windStrong}
            strokeWidth="1"
            strokeDasharray="70 160 130 210"
            className="wind-flow-slow"
          />
        </g>

        {/* Quiet lower roadway horizon lines */}
        <line x1="0" y1="782" x2="1440" y2="782" stroke={windSoft} strokeWidth="1" />
        <line
          x1="0"
          y1="794"
          x2="1440"
          y2="794"
          stroke={windSoft}
          strokeWidth="1"
          strokeDasharray="18 28"
          className="ambient-lane-drift"
        />
        <line x1="0" y1="846" x2="1440" y2="846" stroke={windSoft} strokeWidth="1" />

        {/* Delicate floating wind dashes */}
        <g stroke={windStrong} strokeWidth="1.2" strokeLinecap="round">
          <line x1="0" y1="210" x2="36" y2="210" className="breeze-dash-1" />
          <line x1="0" y1="348" x2="26" y2="348" className="breeze-dash-2" />
          <line x1="0" y1="628" x2="42" y2="628" className="breeze-dash-3" />
          <line x1="0" y1="496" x2="22" y2="496" className="breeze-dash-4" />
        </g>

        {/* Lower foreground lane: calm unhurried taxi cruising left-to-right */}
        <g className="ambient-cab-drive-1">
          <HairlineTaxi stroke={stroke} opacity={isDark ? 0.95 : 1} />
        </g>

        {/* Secondary distant lane: slightly smaller, slower silhouette */}
        <g className="ambient-cab-drive-2">
          <g transform="scale(0.84)">
            <HairlineTaxi stroke={stroke} opacity={isDark ? 0.65 : 0.72} />
          </g>
        </g>

        {/* Subtle distant upper-band taxi contour drifting softly */}
        <g className="ambient-cab-drive-3">
          <g transform="scale(0.68)">
            <HairlineTaxi stroke={stroke} opacity={isDark ? 0.45 : 0.5} />
          </g>
        </g>
      </svg>
    </div>
  )
}
