import { motion } from 'framer-motion'

const LETTERS = [
  { char: 'C', color: '#111214', offset: '0%' },
  { char: 'A', color: '#111214', offset: '0%' },
  { char: 'B', color: '#0066CC', offset: '0%' },
  { char: 'Z', color: '#111214', offset: '0%' },
  { char: 'Y', color: '#111214', offset: '0%' },
]

/**
 * Monumental edge-to-edge editorial wordmark inspired by Lagoon Park's
 * oversized header presence, keeping every letterform razor-sharp and complete.
 */
export default function KineticWordmark() {
  return (
    <div
      aria-label="Cabzy"
      className="mx-auto flex w-full max-w-[1360px] items-baseline justify-between px-4 sm:px-6 md:px-10 select-none overflow-hidden py-1"
    >
      {LETTERS.map((item, idx) => (
        <motion.span
          key={item.char}
          initial={{ y: '65%', opacity: 0, rotate: idx % 2 === 0 ? -3 : 3 }}
          animate={{ y: item.offset, opacity: 1, rotate: 0 }}
          transition={{
            duration: 0.72,
            delay: 0.06 + idx * 0.06,
            ease: [0.16, 1, 0.3, 1],
          }}
          style={{ color: item.color }}
          className="font-condensed font-extrabold uppercase leading-[0.84] tracking-[-0.03em] text-[clamp(4.4rem,16.5vw,13.5rem)]"
        >
          {item.char}
        </motion.span>
      ))}
    </div>
  )
}
