import { useEffect, useRef, useState } from 'react'
import {
  AnimatePresence,
  motion,
  useMotionValueEvent,
  useScroll,
  useTransform,
} from 'framer-motion'
import heroAppleTaxi from '@/assets/hero-apple-taxi.jpg'
import fleetSedan from '@/assets/fleet-sedan.jpg'
import fleetAuto from '@/assets/fleet-auto.jpg'

const EASE = [0.22, 1, 0.36, 1]

const CHAPTERS = [
  {
    index: '01',
    label: 'Request',
    title: 'Tap once. Know everything.',
    description:
      'Enter pickup and drop-off to compare our best prices across Go, Auto, and Bike before dispatching a single captain.',
    metricLabel: 'Pricing',
    metricValue: 'Best Prices',
    statusText: 'Route confirmed',
    image: fleetSedan,
    isStudio: true,
    alt: 'Cabzy Go silver electric sedan',
  },
  {
    index: '02',
    label: 'Verify',
    title: 'Sealed with six digits.',
    description:
      'Every ride generates a private OTP. Your trip never enters transit until your captain confirms your exact pickup code.',
    metricLabel: 'Verification',
    metricValue: '6-Digit OTP',
    statusText: 'Handshake ready',
    image: fleetAuto,
    isStudio: true,
    alt: 'Cabzy Auto modern electric pod',
  },
  {
    index: '03',
    label: 'Arrive',
    title: 'Quiet precision, door to door.',
    description:
      'Follow your assigned captain live over authenticated WebSockets with continuous route progress and zero page refreshes.',
    metricLabel: 'Telemetry',
    metricValue: 'Live GPS',
    statusText: 'In transit',
    image: heroAppleTaxi,
    isStudio: false,
    alt: 'Cabzy twilight sedan cruising along a city avenue',
  },
]

/**
 * Scroll-driven editorial choreography replacing the random circle section:
 * As you scroll through Midnight Cobalt (#0F172A), a live SVG progress road draws
 * itself left-to-right, gliding a cab marker while synchronizing 3 crisp chapters,
 * cross-fading full-bleed visuals, and updating live HUD telemetry.
 */
export default function JourneyStory() {
  const sectionRef = useRef(null)
  const [activeIndex, setActiveIndex] = useState(0)

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start start', 'end end'],
  })

  // Continuous scroll-scrubbed line draw + progress bar
  const routeDraw = useTransform(scrollYProgress, [0.04, 0.92], [0, 1])
  const progressBarScaleX = useTransform(scrollYProgress, [0.02, 0.95], [0, 1])
  const imageParallaxY = useTransform(scrollYProgress, [0, 1], ['3%', '-3%'])

  useMotionValueEvent(scrollYProgress, 'change', (latest) => {
    if (latest < 0.34) {
      setActiveIndex(0)
    } else if (latest < 0.68) {
      setActiveIndex(1)
    } else {
      setActiveIndex(2)
    }
  })

  useEffect(() => {
    // keep initial state deterministic
    setActiveIndex(0)
  }, [])

  const current = CHAPTERS[activeIndex]

  return (
    <section
      ref={sectionRef}
      aria-label="How a Cabzy trip unfolds"
      className="relative bg-[#0F172A] text-[#F6F4EF] lg:h-[240vh]"
    >
      {/* Seamless sweeping curved edge from Alabaster Cream into Midnight Cobalt */}
      <div className="pointer-events-none relative -mt-1 -mb-[2px] w-full bg-[#F6F4EF]">
        <svg viewBox="0 0 1440 120" preserveAspectRatio="none" className="block h-[56px] w-full sm:h-[96px]">
          <path d="M0 16 C380 118 960 -18 1440 76 L1440 122 L0 122 Z" fill="#0F172A" />
        </svg>
      </div>

      {/* Pinned Desktop Stage / Natural Flow Mobile */}
      <div className="lg:sticky lg:top-0 lg:flex lg:min-h-screen lg:flex-col lg:justify-center lg:pt-[76px]">
        <div className="mx-auto w-full max-w-[1320px] px-5 py-16 sm:px-8 lg:py-8">
          {/* Header Row + Live Scroll Progress Line */}
          <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="font-mono text-[12px] font-semibold uppercase tracking-[0.14em] text-[#E9C878]">
                Every journey, choreographed
              </p>
              <h2 className="mt-1.5 font-condensed text-[clamp(2.8rem,6.6vw,4.8rem)] font-extrabold uppercase leading-[0.88] tracking-[-0.02em] text-[#F6F4EF]">
                From tap to arrival
              </h2>
            </div>

            {/* Interactive chapter switcher pills */}
            <div className="flex flex-wrap gap-2">
              {CHAPTERS.map((chap, idx) => {
                const isActive = activeIndex === idx
                return (
                  <button
                    key={chap.index}
                    type="button"
                    onClick={() => setActiveIndex(idx)}
                    className={`rounded-full px-4 py-2 font-mono text-[12px] font-semibold uppercase tracking-[0.08em] transition-colors duration-200 ${
                      isActive
                        ? 'bg-[#E9C878] text-[#111214]'
                        : 'border border-white/15 bg-[#182235] text-[#CBD5E1] hover:border-white/35 hover:text-white'
                    }`}
                  >
                    {chap.index} {chap.label}
                  </button>
                )
              })}
            </div>
          </div>

          {/* Continuous Scroll-Scrubbed Progress Track */}
          <div className="mt-6 hidden h-[2px] w-full overflow-hidden rounded-full bg-white/[0.12] lg:block">
            <motion.div
              style={{ scaleX: progressBarScaleX, transformOrigin: 'left' }}
              className="h-full w-full bg-[#2997FF]"
            />
          </div>

          {/* Asymmetric Architectural Split Stage */}
          <div className="mt-8 grid grid-cols-1 gap-8 lg:mt-10 lg:grid-cols-12 lg:items-center lg:gap-12">
            {/* Left: Synchronized Chapter Storytelling + Scroll-Drawn Curved Route */}
            <div className="flex flex-col justify-between lg:col-span-5">
              <div className="min-h-[210px] sm:min-h-[230px]">
                <AnimatePresence mode="wait" initial={false}>
                  <motion.div
                    key={current.index}
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -12 }}
                    transition={{ duration: 0.34, ease: EASE }}
                  >
                    <span className="font-mono text-[13px] font-semibold tracking-[0.12em] text-[#2997FF]">
                      CHAPTER {current.index} / 03
                    </span>
                    <h3 className="mt-3 font-serif text-[40px] leading-[1.0] tracking-[-0.015em] text-[#F6F4EF] sm:text-[50px]">
                      {current.title}
                    </h3>
                    <p className="mt-4 max-w-[440px] text-[15.5px] leading-[1.6] text-[#CBD5E1] sm:text-[16.5px]">
                      {current.description}
                    </p>
                  </motion.div>
                </AnimatePresence>
              </div>

              {/* Scroll-drawn mini route trajectory SVG */}
              <div className="mt-6 rounded-[18px] border border-white/[0.1] bg-[#162032] p-4 sm:p-5">
                <svg viewBox="0 0 420 68" fill="none" className="h-[58px] w-full" aria-hidden="true">
                  <path
                    d="M22 46 C115 46 135 16 210 18 C285 20 315 46 398 46"
                    stroke="rgba(255,255,255,0.14)"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeDasharray="6 6"
                  />
                  <motion.path
                    d="M22 46 C115 46 135 16 210 18 C285 20 315 46 398 46"
                    stroke="#E9C878"
                    strokeWidth="3"
                    strokeLinecap="round"
                    style={{ pathLength: routeDraw }}
                  />
                  {/* Origin node */}
                  <circle cx="22" cy="46" r="6" fill="#2997FF" stroke="#0F172A" strokeWidth="2.5" />
                  {/* Mid OTP checkpoint */}
                  <circle
                    cx="210"
                    cy="18"
                    r="5.5"
                    fill={activeIndex >= 1 ? '#E9C878' : '#334155'}
                    stroke="#0F172A"
                    strokeWidth="2"
                  />
                  {/* Destination node */}
                  <rect
                    x="391"
                    y="39"
                    width="14"
                    height="14"
                    rx="4"
                    fill={activeIndex >= 2 ? '#F6F4EF' : '#334155'}
                  />
                </svg>

                <div className="mt-1 flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.1em] text-[#94A3B8]">
                  <span className={activeIndex === 0 ? 'text-[#2997FF]' : ''}>Request</span>
                  <span className={activeIndex === 1 ? 'text-[#E9C878]' : ''}>OTP Check</span>
                  <span className={activeIndex === 2 ? 'text-white' : ''}>Arrival</span>
                </div>
              </div>

              {/* Compact Telemetry Row */}
              <div className="mt-5 flex items-center justify-between border-t border-white/[0.1] pt-4 text-[13px]">
                <div>
                  <span className="block font-mono text-[10.5px] uppercase tracking-[0.12em] text-[#94A3B8]">
                    {current.metricLabel}
                  </span>
                  <span className="mt-0.5 block font-mono text-[16px] font-semibold text-[#F6F4EF]">
                    {current.metricValue}
                  </span>
                </div>
                <div className="text-right">
                  <span className="block font-mono text-[10.5px] uppercase tracking-[0.12em] text-[#94A3B8]">
                    Status
                  </span>
                  <span className="mt-0.5 inline-flex items-center gap-2 font-mono text-[13.5px] font-medium text-[#E9C878]">
                    <span className="h-2 w-2 rounded-full bg-[#E9C878] animate-pulse" />
                    {current.statusText}
                  </span>
                </div>
              </div>
            </div>

            {/* Right: Panoramic Cross-Fading Stage (No Random Circle!) */}
            <div className="lg:col-span-7">
              <div
                className={`relative aspect-[4/3] w-full overflow-hidden rounded-[24px] border border-white/[0.12] transition-colors duration-300 ${
                  current.isStudio ? 'bg-[#F6F4EF]' : 'bg-[#182235]'
                }`}
              >
                <AnimatePresence mode="wait" initial={false}>
                  <motion.div
                    key={current.index}
                    initial={{ opacity: 0, scale: 1.04 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.98 }}
                    transition={{ duration: 0.45, ease: EASE }}
                    className="h-full w-full"
                  >
                    <motion.img
                      style={{ y: imageParallaxY }}
                      src={current.image}
                      alt={current.alt}
                      className={
                        current.isStudio
                          ? 'h-full w-full scale-105 object-contain p-6 mix-blend-multiply drop-shadow-[3px_8px_28px_rgba(0,0,0,0.18)] sm:p-10'
                          : 'h-full w-full scale-105 object-cover object-center'
                      }
                    />
                  </motion.div>
                </AnimatePresence>

                {/* Minimal top-left stage index chip */}
                <div className="pointer-events-none absolute left-4 top-4 rounded-full border border-black/[0.08] bg-[#FAF9F6] px-3.5 py-1.5 font-mono text-[11.5px] font-semibold uppercase tracking-[0.1em] text-[#111214]">
                  {current.index} · {current.label}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
