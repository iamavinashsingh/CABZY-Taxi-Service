import { AnimatePresence, motion } from 'framer-motion'
import { cn } from '@/lib/utils'

/**
 * Rolling mechanical taximeter-inspired odometer for live fare displays.
 */
export default function FareOdometer({ value, prefix = '₹', className }) {
  const numeric = Number(value)
  const formatted = Number.isFinite(numeric)
    ? Math.round(numeric).toLocaleString('en-IN')
    : '—'

  return (
    <span className={cn('inline-flex items-baseline font-mono tabular overflow-hidden leading-none', className)}>
      {formatted !== '—' && <span className="mr-0.5 opacity-80">{prefix}</span>}
      {formatted.split('').map((char, idx) => (
        <span key={`${idx}-${formatted.length}`} className="relative inline-block overflow-hidden">
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.span
              key={char}
              initial={{ y: '75%', opacity: 0 }}
              animate={{ y: '0%', opacity: 1 }}
              exit={{ y: '-75%', opacity: 0 }}
              transition={{ type: 'spring', stiffness: 360, damping: 28, mass: 0.7 }}
              className="inline-block"
            >
              {char}
            </motion.span>
          </AnimatePresence>
        </span>
      ))}
    </span>
  )
}
