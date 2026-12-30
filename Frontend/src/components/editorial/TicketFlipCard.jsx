import { useState } from 'react'
import { cn } from '@/lib/utils'

/**
 * Responsive boarding-pass flip card with zero internal overflow or scrolling
 * across mobile, tablet, laptop, and wide desktop screens.
 */
export default function TicketFlipCard({
  number,
  eyebrow,
  title,
  frontHint = 'Tap to inspect',
  frontBody,
  backTitle,
  backContent,
  bgColor = '#0F172A',
  textColor = '#F6F4EF',
  accentColor = '#2997FF',
  notchColor = '#E6EEF6',
  className,
}) {
  const [flipped, setFlipped] = useState(false)

  return (
    <div className={cn('ticket-scene h-[390px] w-full sm:h-[400px] lg:h-[410px]', className)}>
      <div
        role="button"
        tabIndex={0}
        aria-pressed={flipped}
        onClick={(e) => {
          if (e.target.closest('input, button, a')) return
          setFlipped((prev) => !prev)
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            if (e.target.closest('input')) return
            e.preventDefault()
            setFlipped((prev) => !prev)
          }
        }}
        className={cn('ticket-inner cursor-pointer focus-visible:outline-none', flipped && 'is-flipped')}
      >
        {/* Front Face */}
        <div
          style={{ backgroundColor: bgColor, color: textColor }}
          className="ticket-face relative flex flex-col justify-between overflow-hidden rounded-[22px] border border-black/[0.08] p-6 xl:p-7"
        >
          <span
            aria-hidden="true"
            style={{ backgroundColor: notchColor }}
            className="pointer-events-none absolute -left-3.5 top-1/2 h-7 w-7 -translate-y-1/2 rounded-full"
          />
          <span
            aria-hidden="true"
            style={{ backgroundColor: notchColor }}
            className="pointer-events-none absolute -right-3.5 top-1/2 h-7 w-7 -translate-y-1/2 rounded-full"
          />

          <div className="flex items-start justify-between gap-2">
            <span
              style={{ color: accentColor }}
              className="font-mono text-[11.5px] font-semibold uppercase tracking-[0.14em]"
            >
              {eyebrow}
            </span>
            <span className="font-mono text-[12px] opacity-60 tabular">{number}</span>
          </div>

          <div className="my-auto py-4">
            <h3 className="font-serif text-[38px] leading-[1.0] tracking-[-0.015em] xl:text-[46px]">
              {title}
            </h3>
            <p className="mt-3 text-[14.5px] leading-relaxed opacity-80">
              {frontBody}
            </p>
          </div>

          <div className="flex items-center justify-between border-t border-dashed border-current/25 pt-4 text-[12px] font-medium uppercase tracking-[0.1em]">
            <span className="opacity-75">{frontHint}</span>
            <span style={{ color: accentColor }}>Flip</span>
          </div>
        </div>

        {/* Back Face */}
        <div
          style={{ backgroundColor: '#FAF9F6', color: '#111214' }}
          className="ticket-face ticket-back relative flex flex-col justify-between overflow-hidden rounded-[22px] border border-[#D8D3C6] p-6 xl:p-7"
        >
          <span
            aria-hidden="true"
            style={{ backgroundColor: notchColor }}
            className="pointer-events-none absolute -left-3.5 top-1/2 h-7 w-7 -translate-y-1/2 rounded-full border border-[#D8D3C6]"
          />
          <span
            aria-hidden="true"
            style={{ backgroundColor: notchColor }}
            className="pointer-events-none absolute -right-3.5 top-1/2 h-7 w-7 -translate-y-1/2 rounded-full border border-[#D8D3C6]"
          />

          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-[11.5px] font-semibold uppercase tracking-[0.14em] text-[#0066CC]">
              {backTitle || 'Details'}
            </span>
            <button
              type="button"
              onClick={() => setFlipped(false)}
              className="text-[12px] font-medium text-[#5F5E59] transition-colors hover:text-[#111214]"
            >
              Close
            </button>
          </div>

          <div className="my-auto w-full px-1 py-2">{backContent}</div>

          <div className="border-t border-dashed border-[#D8D3C6] pt-3.5 text-center font-mono text-[11px] uppercase tracking-[0.12em] text-[#5F5E59]">
            Cabzy Protocol · {number}
          </div>
        </div>
      </div>
    </div>
  )
}
