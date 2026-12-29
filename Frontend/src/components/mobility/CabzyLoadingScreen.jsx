import { motion } from 'framer-motion'
import { CabzyLogo } from './CabzyBrand'

export default function CabzyLoadingScreen({
  message = 'Preparing your route…',
  tone = 'light',
}) {
  const isDark = tone === 'dark'

  return (
    <div
      className={`h-dvh-screen flex w-full flex-col items-center justify-center px-6 ${
        isDark ? 'bg-[#000000] text-white' : 'bg-[#f5f5f7] text-[#1d1d1f]'
      }`}
    >
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, ease: [0.25, 0.1, 0.25, 1] }}
        className="flex flex-col items-center"
      >
        <CabzyLogo tone={isDark ? 'dark' : 'light'} size="lg" />

        <div className="mt-8 flex flex-col items-center">
          <svg
            width="148"
            height="54"
            viewBox="0 0 148 54"
            fill="none"
            className="overflow-visible"
            aria-hidden="true"
          >
            <line
              x1="4"
              y1="46"
              x2="144"
              y2="46"
              stroke={isDark ? 'rgba(255,255,255,0.14)' : 'rgba(29,29,31,0.12)'}
              strokeWidth="2"
              strokeLinecap="round"
            />
            <line
              x1="10"
              y1="46"
              x2="138"
              y2="46"
              stroke={isDark ? '#2997ff' : '#0066cc'}
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeDasharray="16 20"
              className="road-dash-anim"
            />
            <g className="cab-bounce">
              <rect x="61" y="9" width="20" height="4.5" rx="2.25" fill={isDark ? '#2997ff' : '#0066cc'} />
              <path
                d="M28 35V29.5C28 26.8 29.8 24.7 32.5 24.2L42 22.4L52.5 15C54.3 13.7 56.6 13 59 13H84C86.8 13 89.4 14 91.5 15.8L100.5 22.8L112.5 24.5C115.6 25 118 27.6 118 30.8V35C118 36.8 116.5 38.2 114.8 38.2H31.2C29.4 38.2 28 36.8 28 35Z"
                fill={isDark ? '#ffffff' : '#1d1d1f'}
              />
              <path
                d="M47 22.6L54.2 17.1C55.4 16.2 56.9 15.8 58.4 15.8H70.5V22.6H47Z"
                fill={isDark ? '#000000' : '#f5f5f7'}
                fillOpacity={isDark ? '0.45' : '0.3'}
              />
              <path
                d="M73.5 15.8H82.8C84.7 15.8 86.5 16.4 87.9 17.6L94.2 22.6H73.5V15.8Z"
                fill={isDark ? '#000000' : '#f5f5f7'}
                fillOpacity={isDark ? '0.45' : '0.3'}
              />
            </g>
            <g className="wheel-spin">
              <circle cx="46" cy="38" r="7.5" fill={isDark ? '#1d1d1f' : '#1d1d1f'} stroke={isDark ? '#ffffff' : '#f5f5f7'} strokeWidth="2" />
              <line x1="46" y1="32.5" x2="46" y2="43.5" stroke="#86868b" strokeWidth="1.2" />
              <line x1="40.5" y1="38" x2="51.5" y2="38" stroke="#86868b" strokeWidth="1.2" />
            </g>
            <g className="wheel-spin">
              <circle cx="100" cy="38" r="7.5" fill={isDark ? '#1d1d1f' : '#1d1d1f'} stroke={isDark ? '#ffffff' : '#f5f5f7'} strokeWidth="2" />
              <line x1="100" y1="32.5" x2="100" y2="43.5" stroke="#86868b" strokeWidth="1.2" />
              <line x1="94.5" y1="38" x2="105.5" y2="38" stroke="#86868b" strokeWidth="1.2" />
            </g>
          </svg>

          <p className={`mt-4 text-[14px] tracking-[-0.01em] ${isDark ? 'text-[#cccccc]' : 'text-[#6e6e73]'}`}>
            {message}
          </p>
        </div>
      </motion.div>
    </div>
  )
}
