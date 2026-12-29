import { useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AnimatePresence, motion, useScroll, useTransform } from 'framer-motion'
import { ShieldCheck } from 'lucide-react'
import heroAppleTaxi from '@/assets/hero-apple-taxi.jpg'
import { CabzyLogo } from '@/components/mobility/CabzyBrand'
import AppleButton from '@/components/apple/AppleButton'
import FareOdometer from '@/components/apple/FareOdometer'
import InteractiveRoutePreview from '@/components/apple/InteractiveRoutePreview'
import OtpInput from '@/components/mobility/OtpInput'
import { VEHICLE_CATALOG } from '@/lib/utils'

const EASE = [0.25, 0.1, 0.25, 1]
const SPRING = { type: 'spring', stiffness: 460, damping: 36, mass: 0.8 }

const SAMPLE_ROUTES = [
  { origin: 'Connaught Place', destination: 'IGI Airport T3', distanceKm: 14.2, durationMin: 24 },
  { origin: 'Cyber Hub', destination: 'India Gate', distanceKm: 19.6, durationMin: 31 },
  { origin: 'Hauz Khas', destination: 'Khan Market', distanceKm: 6.4, durationMin: 14 },
]

// Matches Backend/services/ride.service.js exact formula
const RATE_TABLE = {
  car: { base: 50, perKm: 13, perMin: 2.25 },
  auto: { base: 30, perKm: 8, perMin: 1.25 },
  bike: { base: 20, perKm: 6, perMin: 1 },
}

function calcSampleFare(key, distanceKm, durationMin) {
  const r = RATE_TABLE[key]
  return Math.round(r.base + distanceKm * r.perKm + durationMin * r.perMin)
}

export default function Start() {
  const navigate = useNavigate()
  const heroRef = useRef(null)
  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  })

  const heroImageY = useTransform(scrollYProgress, [0, 1], ['0%', '12%'])
  const heroImageScale = useTransform(scrollYProgress, [0, 1], [1, 1.05])
  const heroTextY = useTransform(scrollYProgress, [0, 1], ['0%', '14%'])

  const [activeVehicleKey, setActiveVehicleKey] = useState('car')
  const [routeIndex, setRouteIndex] = useState(0)
  const [demoOtp, setDemoOtp] = useState('')
  const demoOtpVerified = demoOtp.length === 6

  const activeRoute = SAMPLE_ROUTES[routeIndex]
  const activeVehicle = VEHICLE_CATALOG.find((v) => v.key === activeVehicleKey) || VEHICLE_CATALOG[0]
  const sampleFare = calcSampleFare(activeVehicleKey, activeRoute.distanceKm, activeRoute.durationMin)

  return (
    <div className="min-h-screen bg-canvas text-ink overflow-x-clip">
      {/* ── Slim Solid Apple Global Nav (44px, pure matte black, zero glass) ── */}
      <header className="sticky top-0 z-50 bg-surface-black">
        <div className="mx-auto flex h-11 max-w-[1280px] items-center justify-between px-4 sm:px-8">
          <Link to="/" className="shrink-0">
            <CabzyLogo tone="dark" size="sm" />
          </Link>

          <nav className="hidden items-center gap-7 text-[12px] font-normal tracking-[-0.01em] text-[#e5e5e7] md:flex">
            <a href="#experience" className="transition-colors hover:text-white">Experience</a>
            <a href="#fleet" className="transition-colors hover:text-white">Fleet</a>
            <a href="#safety" className="transition-colors hover:text-white">Safety</a>
            <Link to="/captain-login" className="transition-colors hover:text-white">Drive</Link>
          </nav>

          <div className="flex items-center gap-4">
            <Link
              to="/login"
              className="hidden text-[12px] font-normal text-[#e5e5e7] transition-colors hover:text-white sm:inline-block"
            >
              Sign in
            </Link>
            <button
              type="button"
              onClick={() => navigate('/signup')}
              className="inline-flex h-7 items-center rounded-full bg-primary px-3.5 text-[12px] font-normal text-white transition-colors hover:bg-primary-focus active:scale-95"
            >
              Book now
            </button>
          </div>
        </div>
      </header>

      {/* ── TILE 1: Pure Black Full-Bleed Hero ── */}
      <section
        ref={heroRef}
        className="relative flex min-h-[calc(100dvh-44px)] w-full flex-col justify-between overflow-hidden bg-surface-black text-white"
      >
        <motion.div
          style={{ y: heroImageY, scale: heroImageScale }}
          className="pointer-events-none absolute inset-0"
        >
          <img
            src={heroAppleTaxi}
            alt="Minimalist obsidian electric sedan taxi cruising on a twilight avenue"
            className="h-full w-full object-cover object-[72%_center] sm:object-[66%_center] lg:object-right"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-black via-black/75 to-transparent lg:w-[66%]" />
          <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-black/35" />
        </motion.div>

        <motion.div
          style={{ y: heroTextY }}
          className="relative z-10 mx-auto flex w-full max-w-[1280px] flex-1 flex-col justify-center px-5 py-16 sm:px-8 sm:py-24"
        >
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: EASE }}
            className="max-w-[580px]"
          >
            <p className="text-[13px] font-semibold tracking-[0.02em] text-primary-on-dark">
              Cabzy Mobility
            </p>
            <h1 className="mt-2 font-display text-[clamp(2.8rem,6.8vw,5rem)] font-semibold leading-[1.05] tracking-[-0.03em] text-white">
              The city,
              <br />
              reimagined.
            </h1>
            <p className="mt-5 max-w-[440px] text-[19px] font-light leading-[1.45] text-[#d2d2d7] sm:text-[22px]">
              Cars, electric autos, and bikes. Upfront fares, live tracking, and OTP-verified pickups.
            </p>

            {/* Pure text-only Apple pill buttons */}
            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
              <AppleButton variant="primaryLg" onClick={() => navigate('/login')}>
                Book a Ride
              </AppleButton>
              <AppleButton
                variant="outlineDark"
                size="lg"
                onClick={() => navigate('/captain-login')}
              >
                Drive with Cabzy
              </AppleButton>
            </div>
          </motion.div>
        </motion.div>

        {/* Quiet solid-line capability bar */}
        <div className="relative z-10 border-t border-white/[0.12] bg-surface-black/80">
          <div className="mx-auto grid max-w-[1280px] grid-cols-1 gap-3 px-5 py-4 text-[13px] text-[#cccccc] sm:grid-cols-3 sm:px-8">
            <span>Go, Auto, and Bike in one tap</span>
            <span>6-digit OTP verification on every pickup</span>
            <span>Real-time captain location updates</span>
          </div>
        </div>
      </section>

      {/* ── TILE 2: Parchment (#f5f5f7) — Interactive Live Booking Preview ── */}
      <section id="experience" className="bg-canvas-parchment py-20 sm:py-28">
        <div className="mx-auto max-w-[1280px] px-5 sm:px-8">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.5, ease: EASE }}
            className="mx-auto max-w-[660px] text-center"
          >
            <h2 className="font-display text-[34px] font-semibold leading-[1.09] tracking-[-0.025em] text-ink sm:text-[44px]">
              Know the fare before you go.
            </h2>
            <p className="mt-3 text-[17px] font-normal leading-[1.47] text-[#6e6e73] sm:text-[19px]">
              Select a route and vehicle class to preview Cabzy&apos;s upfront pricing and live path tracking.
            </p>
          </motion.div>

          <div className="apple-card-light mx-auto mt-12 max-w-[1040px] rounded-[24px] p-5 sm:p-8">
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center">
              <div className="lg:col-span-7">
                <div className="mb-3.5 flex flex-wrap gap-2">
                  {SAMPLE_ROUTES.map((route, idx) => (
                    <button
                      key={route.destination}
                      type="button"
                      onClick={() => setRouteIndex(idx)}
                      className={`relative rounded-full px-3.5 py-1.5 text-[12.5px] font-medium transition-colors ${
                        routeIndex === idx ? 'text-white' : 'bg-[#f5f5f7] text-[#333333] hover:bg-[#e8e8ed]'
                      }`}
                    >
                      {routeIndex === idx && (
                        <motion.span
                          layoutId="route-chip-pill"
                          transition={SPRING}
                          className="absolute inset-0 rounded-full bg-ink"
                        />
                      )}
                      <span className="relative z-10">{route.origin} → {route.destination}</span>
                    </button>
                  ))}
                </div>

                <InteractiveRoutePreview
                  origin={activeRoute.origin}
                  destination={activeRoute.destination}
                  distance={`${activeRoute.distanceKm} km`}
                  eta={`${activeRoute.durationMin} min`}
                />
              </div>

              <div className="flex flex-col lg:col-span-5">
                <div className="relative grid grid-cols-3 rounded-full bg-[#f5f5f7] p-1">
                  {VEHICLE_CATALOG.map((v) => (
                    <button
                      key={v.key}
                      type="button"
                      onClick={() => setActiveVehicleKey(v.key)}
                      className={`relative z-10 h-9 rounded-full text-[13px] font-semibold transition-colors ${
                        activeVehicleKey === v.key ? 'text-ink' : 'text-[#6e6e73] hover:text-ink'
                      }`}
                    >
                      {activeVehicleKey === v.key && (
                        <motion.span
                          layoutId="fleet-demo-pill"
                          transition={SPRING}
                          className="absolute inset-0 -z-10 rounded-full bg-white border border-black/[0.06]"
                        />
                      )}
                      {v.shortName}
                    </button>
                  ))}
                </div>

                <div className="relative mt-4 flex aspect-[4/3] items-center justify-center overflow-hidden rounded-[18px] bg-canvas-parchment">
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.img
                      key={activeVehicle.key}
                      src={activeVehicle.image}
                      alt={activeVehicle.name}
                      initial={{ opacity: 0, x: 18 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -18 }}
                      transition={{ duration: 0.26, ease: EASE }}
                      className="h-full w-full object-contain mix-blend-multiply drop-shadow-[3px_5px_24px_rgba(0,0,0,0.18)]"
                    />
                  </AnimatePresence>
                </div>

                <div className="mt-5 flex items-end justify-between border-t border-[#e8e8ed] pt-4">
                  <div>
                    <p className="text-[12px] text-[#6e6e73]">
                      Sample fare · {activeVehicle.name}
                    </p>
                    <div className="mt-1 text-[32px] font-semibold tracking-[-0.025em] text-ink">
                      <FareOdometer value={sampleFare} />
                    </div>
                  </div>
                  <AppleButton variant="primary" onClick={() => navigate('/signup')}>
                    Book
                  </AppleButton>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── TILE 3: Pure White (#ffffff) — Fleet Gallery ── */}
      <section id="fleet" className="bg-canvas py-20 sm:py-28">
        <div className="mx-auto max-w-[1280px] px-5 sm:px-8">
          <div className="mx-auto max-w-[640px] text-center">
            <h2 className="font-display text-[34px] font-semibold leading-[1.09] tracking-[-0.025em] text-ink sm:text-[44px]">
              Choose how you move.
            </h2>
            <p className="mt-3 text-[17px] text-[#6e6e73]">
              Three thoughtfully sized vehicles for every urban journey.
            </p>
          </div>

          <div className="mt-14 grid grid-cols-1 gap-6 lg:grid-cols-3">
            {VEHICLE_CATALOG.map((vehicle, idx) => {
              const rate = RATE_TABLE[vehicle.key]
              const seatLabel =
                vehicle.key === 'car'
                  ? '4 or 6 seats'
                  : vehicle.key === 'auto'
                    ? '3 seats'
                    : '1 seat'

              return (
                <motion.article
                  key={vehicle.key}
                  initial={{ opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.48, delay: idx * 0.06, ease: EASE }}
                  className="apple-card-light flex flex-col overflow-hidden"
                >
                  <div className="flex aspect-[4/3] items-center justify-center bg-canvas-parchment p-4">
                    <img
                      src={vehicle.image}
                      alt={vehicle.name}
                      loading="lazy"
                      className="h-full w-full object-contain mix-blend-multiply drop-shadow-[3px_5px_24px_rgba(0,0,0,0.18)] transition-transform duration-300 ease-out hover:scale-[1.03]"
                    />
                  </div>
                  <div className="flex flex-1 flex-col p-6">
                    <h3 className="text-[21px] font-semibold tracking-[-0.015em] text-ink">
                      {vehicle.name}
                    </h3>
                    <p className="mt-1 text-[14.5px] text-[#6e6e73]">{vehicle.tagline}</p>

                    <div className="mt-5 flex items-center justify-between border-t border-[#f0f0f0] pt-4 text-[13.5px]">
                      <span className="text-[#333333] tabular">
                        ₹{rate.base} base · ₹{rate.perKm}/km
                      </span>
                      <span className="text-[#6e6e73]">{seatLabel}</span>
                    </div>

                    <div className="mt-4">
                      <Link
                        to="/login"
                        className="text-[14.5px] font-normal text-primary hover:underline"
                      >
                        Book {vehicle.shortName} ›
                      </Link>
                    </div>
                  </div>
                </motion.article>
              )
            })}
          </div>
        </div>
      </section>

      {/* ── TILE 4: Near-Black Tile 1 (#272729) — Interactive OTP Verification ── */}
      <section id="safety" className="bg-surface-tile-1 py-20 text-white sm:py-28">
        <div className="mx-auto grid max-w-[1280px] grid-cols-1 items-center gap-12 px-5 sm:px-8 lg:grid-cols-2 lg:gap-16">
          <div>
            <p className="text-[13px] font-semibold tracking-[0.02em] text-primary-on-dark">
              Safety
            </p>
            <h2 className="mt-2 font-display text-[34px] font-semibold leading-[1.09] tracking-[-0.025em] sm:text-[44px]">
              Verified before the wheels turn.
            </h2>
            <p className="mt-4 max-w-[460px] text-[17px] font-normal leading-[1.5] text-[#cccccc]">
              Every pickup requires your unique 6-digit OTP before the ride can begin. Try typing any six digits to experience the verification flow.
            </p>
            <div className="mt-8">
              <AppleButton variant="primaryLg" onClick={() => navigate('/signup')}>
                Create Account
              </AppleButton>
            </div>
          </div>

          <div className="apple-card-dark mx-auto w-full max-w-[450px] rounded-[24px] p-6 sm:p-8">
            <div className="flex items-center justify-between border-b border-white/[0.1] pb-4">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-primary-on-dark" />
                <span className="text-[14px] font-medium text-white">Pickup Handshake</span>
              </div>
              <span className="text-[12px] text-[#8e8e93]">Interactive demo</span>
            </div>

            <p className="mt-6 text-center text-[13.5px] text-[#cccccc]">
              Enter any 6 digits to test verification
            </p>

            <div className="mt-4">
              <OtpInput
                value={demoOtp}
                onChange={setDemoOtp}
                success={demoOtpVerified}
                tone="dark"
              />
            </div>

            {demoOtpVerified && (
              <div className="mt-4 text-center">
                <button
                  type="button"
                  onClick={() => setDemoOtp('')}
                  className="text-[13px] font-normal text-primary-on-dark hover:underline"
                >
                  Reset demo code
                </button>
              </div>
            )}

            <div className="mt-7 space-y-2.5 border-t border-white/[0.1] pt-5 text-[13px]">
              <div className="flex items-center justify-between">
                <span className="text-[#a1a1a6]">Timing-safe OTP check</span>
                <span className="text-white">Enabled</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#a1a1a6]">Rate-limited attempts</span>
                <span className="text-white">Enforced</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#a1a1a6]">Captain ownership verification</span>
                <span className="text-white">Active</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── TILE 5: Parchment (#f5f5f7) — Captain Callout ── */}
      <section className="bg-canvas-parchment py-20 sm:py-28">
        <div className="mx-auto max-w-[980px] px-5 text-center sm:px-8">
          <p className="text-[13px] font-semibold tracking-[0.02em] text-primary">Cabzy Captain</p>
          <h2 className="mt-2 font-display text-[34px] font-semibold leading-[1.09] tracking-[-0.025em] text-ink sm:text-[44px]">
            Drive with clarity and control.
          </h2>
          <p className="mx-auto mt-4 max-w-[540px] text-[17px] leading-[1.47] text-[#6e6e73]">
            Go online in one switch, receive nearby requests instantly, verify pickups by OTP, and keep 75% of every completed fare.
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <AppleButton variant="primaryLg" onClick={() => navigate('/captain-signup')}>
              Become a Captain
            </AppleButton>
            <AppleButton variant="outline" size="lg" onClick={() => navigate('/captain-login')}>
              Captain Sign In
            </AppleButton>
          </div>
        </div>
      </section>

      {/* ── Minimal Apple Footer ── */}
      <footer className="border-t border-[#d2d2d7] bg-canvas-parchment">
        <div className="mx-auto flex max-w-[1280px] flex-col gap-6 px-5 py-10 sm:px-8 md:flex-row md:items-center md:justify-between">
          <div>
            <CabzyLogo tone="light" size="sm" />
            <p className="mt-1.5 text-[12px] text-[#6e6e73]">
              The city, reimagined.
            </p>
          </div>
          <div className="flex flex-wrap gap-x-6 gap-y-2 text-[12px] text-[#333333]">
            <Link to="/login" className="hover:text-primary">Rider Sign In</Link>
            <Link to="/signup" className="hover:text-primary">Create Account</Link>
            <Link to="/captain-login" className="hover:text-primary">Captain Sign In</Link>
            <Link to="/captain-signup" className="hover:text-primary">Register Vehicle</Link>
          </div>
          <p className="text-[12px] text-[#6e6e73]">
            Copyright © {new Date().getFullYear()} Cabzy Inc.
          </p>
        </div>
      </footer>
    </div>
  )
}
