import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { getVehicleMeta } from '@/lib/utils'

const STATUS_MESSAGES = [
  'Scanning nearby captains…',
  'Checking fastest pickup ETA…',
  'Confirming vehicle availability…',
  'Holding your upfront fare…',
]

export default function VehicleRadarLoader({ vehicleType = 'car' }) {
  const [elapsed, setElapsed] = useState(0)
  const [messageIndex, setMessageIndex] = useState(0)
  const vehicle = getVehicleMeta(vehicleType)

  useEffect(() => {
    const timer = window.setInterval(() => setElapsed((p) => p + 1), 1000)
    const rotator = window.setInterval(
      () => setMessageIndex((p) => (p + 1) % STATUS_MESSAGES.length),
      3200
    )
    return () => {
      window.clearInterval(timer)
      window.clearInterval(rotator)
    }
  }, [])

  const mins = Math.floor(elapsed / 60)
  const secs = String(elapsed % 60).padStart(2, '0')

  return (
    <div className="flex flex-col items-center py-4">
      <div className="relative flex h-44 w-44 items-center justify-center">
        <div className="absolute h-24 w-24 rounded-full border border-[#e0e0e0]" />
        <div className="absolute h-[134px] w-[134px] rounded-full border border-[#e8e8ed]" />
        <div className="absolute h-44 w-44 rounded-full border border-[#f0f0f2]" />

        <div className="radar-ring absolute h-24 w-24 rounded-full border border-primary/45" style={{ animationDelay: '0s' }} />
        <div className="radar-ring absolute h-24 w-24 rounded-full border border-primary/35" style={{ animationDelay: '1.25s' }} />

        <motion.div
          animate={{ rotate: 360 }}
          transition={{ repeat: Infinity, duration: 4.5, ease: 'linear' }}
          className="absolute inset-0"
        >
          <svg viewBox="0 0 176 176" className="h-full w-full" aria-hidden="true">
            <circle
              cx="88"
              cy="88"
              r="67"
              fill="none"
              stroke="#0066cc"
              strokeWidth="2"
              strokeDasharray="88 332"
              strokeLinecap="round"
            />
          </svg>
        </motion.div>

        <div className="relative z-10 flex h-24 w-24 items-center justify-center overflow-hidden rounded-full border border-[#e0e0e0] bg-[#f5f5f7] p-2">
          <img
            src={vehicle.image}
            alt={vehicle.name}
            className="h-full w-full scale-110 object-contain mix-blend-multiply"
          />
        </div>
      </div>

      <div className="mt-2 flex h-6 items-center justify-center">
        <AnimatePresence mode="wait">
          <motion.p
            key={messageIndex}
            initial={{ opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -5 }}
            transition={{ duration: 0.22, ease: [0.25, 0.1, 0.25, 1] }}
            className="text-[14px] font-normal text-[#333333]"
          >
            {STATUS_MESSAGES[messageIndex]}
          </motion.p>
        </AnimatePresence>
      </div>

      <span className="mt-2 inline-flex items-center gap-2 rounded-full bg-[#f5f5f7] px-3.5 py-1 font-mono text-[12px] font-medium text-[#6e6e73] tabular">
        <span className="h-1.5 w-1.5 rounded-full bg-primary animate-pulse" />
        Elapsed {mins}:{secs}
      </span>
    </div>
  )
}
