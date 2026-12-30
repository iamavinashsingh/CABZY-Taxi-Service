import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  AnimatePresence,
  motion,
  useScroll,
  useTransform,
} from 'framer-motion'
import { Check, Star } from 'lucide-react'
import heroAppleTaxi from '@/assets/hero-apple-taxi.jpg'
import fleetSedan from '@/assets/fleet-sedan.jpg'
import fleetAuto from '@/assets/fleet-auto.jpg'
import fleetBike from '@/assets/fleet-bike.jpg'
import { CabzyLogo } from '@/components/mobility/CabzyBrand'
import KineticWordmark from '@/components/editorial/KineticWordmark'
import JourneyStory from '@/components/editorial/JourneyStory'
import TicketFlipCard from '@/components/editorial/TicketFlipCard'
import InteractiveRoutePreview from '@/components/apple/InteractiveRoutePreview'
import FareOdometer from '@/components/apple/FareOdometer'
import OtpInput from '@/components/mobility/OtpInput'
import AppleButton from '@/components/apple/AppleButton'
import { VEHICLE_CATALOG } from '@/lib/utils'

const EASE = [0.22, 1, 0.36, 1]
const SPRING = { type: 'spring', stiffness: 420, damping: 34 }

const SAMPLE_ROUTES = [
  {
    origin: 'Connaught Place',
    destination: 'IGI Airport T3',
    distanceKm: 14.2,
    durationMin: 24,
    bestPrices: { car: 289, auto: 169, bike: 99 },
  },
  {
    origin: 'Cyber Hub',
    destination: 'India Gate',
    distanceKm: 19.6,
    durationMin: 31,
    bestPrices: { car: 369, auto: 219, bike: 129 },
  },
  {
    origin: 'Hauz Khas',
    destination: 'Khan Market',
    distanceKm: 6.4,
    durationMin: 14,
    bestPrices: { car: 139, auto: 79, bike: 49 },
  },
]

const MARQUEE_ITEMS = [
  'Best Prices',
  'OTP-Verified Pickups',
  'Cabzy Go',
  'Cabzy Auto',
  'Cabzy Bike',
  '5-Star Community',
  '75% Captain Share',
  'Simple Upfront Fares',
]

const REVIEWS = [
  {
    id: 'r1',
    role: 'rider',
    name: 'Ananya Verma',
    initials: 'AV',
    city: 'New Delhi',
    tier: 'Cabzy Go',
    quote:
      'I take Cabzy to IGI Airport every month. Best prices every single time, spotless sedans, and the OTP check makes late-night pickups feel genuinely safe.',
  },
  {
    id: 'c1',
    role: 'captain',
    name: 'Rajesh Sharma',
    initials: 'RS',
    city: 'New Delhi',
    tier: 'Cabzy Go Captain',
    quote:
      'Keeping 75% of every trip changed my monthly savings completely. Routes are accurate, riders are polite, and daily earnings are super clear.',
  },
  {
    id: 'r2',
    role: 'rider',
    name: 'Rohan Kulkarni',
    initials: 'RK',
    city: 'Bengaluru',
    tier: 'Cabzy Auto',
    quote:
      'Switched my daily office commute to Cabzy Auto. Pickup arrives within three minutes, honest best prices, and zero surprises when I step out.',
  },
  {
    id: 'c2',
    role: 'captain',
    name: 'Imran Siddiqui',
    initials: 'IS',
    city: 'Hyderabad',
    tier: 'Cabzy Auto Captain',
    quote:
      'I choose my own hours and love the smooth OTP start. Riders verify in seconds and I head straight to the drop-off. Best partner app I have used.',
  },
  {
    id: 'r3',
    role: 'rider',
    name: 'Meera Nair',
    initials: 'MN',
    city: 'Mumbai',
    tier: 'Cabzy Bike',
    quote:
      'Beating evening traffic used to drain my budget. With Cabzy Bike I get the fastest ride home at the best price, and live tracking keeps my family relaxed.',
  },
  {
    id: 'c3',
    role: 'captain',
    name: 'Kavita Deshmukh',
    initials: 'KD',
    city: 'Pune',
    tier: 'Cabzy Bike Captain',
    quote:
      'Started driving part-time after college. Quick ride requests, easy payouts to UPI, transparent trip history, and helpful support whenever I need it.',
  },
]

const REVIEW_FILTERS = [
  { key: 'all', label: 'All Reviews' },
  { key: 'rider', label: 'Riders' },
  { key: 'captain', label: 'Captains' },
]

export default function Start() {
  const navigate = useNavigate()
  const [showFloatingCta, setShowFloatingCta] = useState(false)
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1068 : true
  )
  const [routeIndex, setRouteIndex] = useState(0)
  const [vehicleKey, setVehicleKey] = useState('car')
  const [reviewFilter, setReviewFilter] = useState('all')
  const [demoOtp, setDemoOtp] = useState('')

  const collageRef = useRef(null)
  const fleetTrackRef = useRef(null)

  const { scrollYProgress: collageProgress } = useScroll({
    target: collageRef,
    offset: ['start end', 'end start'],
  })
  const floatLeftY = useTransform(collageProgress, [0, 1], [50, -60])
  const floatRightY = useTransform(collageProgress, [0, 1], [-45, 55])
  const floatBottomLeftY = useTransform(collageProgress, [0, 1], [65, -35])
  const floatBottomRightY = useTransform(collageProgress, [0, 1], [35, -70])

  const { scrollYProgress: fleetProgress } = useScroll({
    target: fleetTrackRef,
    offset: ['start start', 'end end'],
  })
  const fleetTranslateX = useTransform(fleetProgress, [0.05, 0.95], ['0%', '-22%'])

  useEffect(() => {
    const onResize = () => setIsDesktop(window.innerWidth >= 1068)
    const onScroll = () => {
      const y = window.scrollY
      const docHeight = document.documentElement.scrollHeight - window.innerHeight
      setShowFloatingCta(y > 600 && y < docHeight - 540)
    }
    onResize()
    onScroll()
    window.addEventListener('resize', onResize)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      window.removeEventListener('resize', onResize)
      window.removeEventListener('scroll', onScroll)
    }
  }, [])

  const activeRoute = SAMPLE_ROUTES[routeIndex]
  const activeVehicle = VEHICLE_CATALOG.find((v) => v.key === vehicleKey) || VEHICLE_CATALOG[0]
  const bestPrice = activeRoute.bestPrices[vehicleKey]
  const visibleReviews =
    reviewFilter === 'all' ? REVIEWS : REVIEWS.filter((r) => r.role === reviewFilter)
  const demoVerified = demoOtp.length === 6

  return (
    <div className="min-h-screen bg-[#F6F4EF] text-[#111214] overflow-x-clip">
      {/* ── Floating Cream Capsule Header ── */}
      <header className="fixed inset-x-0 top-4 z-50 px-4 sm:top-5 sm:px-8">
        <div className="mx-auto flex h-[54px] max-w-[1320px] items-center justify-between rounded-full border border-[#D8D3C6] bg-[#FAF9F6] px-4 sm:px-6">
          <div className="flex items-center gap-6">
            <Link to="/" className="shrink-0">
              <CabzyLogo tone="light" size="sm" />
            </Link>
            <nav className="hidden items-center gap-6 text-[13.5px] font-medium text-[#5F5E59] md:flex">
              <a href="#fleet" className="transition-colors hover:text-[#111214]">Fleet</a>
              <a href="#fares" className="transition-colors hover:text-[#111214]">Prices</a>
              <a href="#trust" className="transition-colors hover:text-[#111214]">Safety</a>
              <a href="#reviews" className="transition-colors hover:text-[#111214]">Reviews</a>
              <Link to="/captain-login" className="transition-colors hover:text-[#111214]">Drive</Link>
            </nav>
          </div>

          <div className="flex items-center gap-3 sm:gap-4">
            <Link
              to="/login"
              className="text-[13.5px] font-medium text-[#111214] transition-opacity hover:opacity-65"
            >
              Sign in
            </Link>
            <AppleButton
              variant="primary"
              size="sm"
              onClick={() => navigate('/signup')}
              className="h-9 px-4 text-[13px] font-medium"
            >
              Book a Ride
            </AppleButton>
          </div>
        </div>
      </header>

      {/* ── Floating Desktop CTA Pill ── */}
      <AnimatePresence>
        {showFloatingCta && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            transition={{ duration: 0.25, ease: EASE }}
            className="pointer-events-none fixed inset-x-0 bottom-5 z-40 hidden justify-center px-4 sm:flex"
          >
            <AppleButton
              variant="primaryLg"
              onClick={() => navigate('/login')}
              className="pointer-events-auto h-11 px-7 text-[14.5px] font-semibold shadow-[0_12px_28px_rgba(15,23,42,0.28)]"
            >
              Book a Ride
            </AppleButton>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── SECTION 1: Monumental CABZY Wordmark + Framed Cinema Hero Card ── */}
      <section className="relative bg-[#F6F4EF] pt-[80px] pb-12 sm:pt-[86px] sm:pb-16">
        <KineticWordmark />

        <div className="relative z-10 mx-auto mt-3 max-w-[1360px] px-3 sm:mt-4 sm:px-6 md:px-10">
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.99 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.72, delay: 0.16, ease: EASE }}
            className="relative flex min-h-[460px] flex-col justify-end overflow-hidden rounded-[24px] bg-[#0F172A] sm:min-h-[540px] lg:min-h-[580px]"
          >
            <img
              src={heroAppleTaxi}
              alt="Sleek obsidian electric sedan taxi gliding across a wet twilight avenue"
              className="hero-ken-burns absolute inset-0 h-full w-full object-cover object-[70%_center]"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0B1120]/94 via-[#0B1120]/50 to-[#0B1120]/18" />

            <div className="relative z-10 mx-auto flex w-full max-w-[920px] flex-col items-center px-6 pb-11 pt-24 text-center sm:px-10 sm:pb-14">
              <motion.p
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.34, ease: EASE }}
                className="font-serif italic text-[22px] text-[#E9C878] sm:text-[28px]"
              >
                Quietly luxurious. Always on time.
              </motion.p>

              <motion.h1
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.42, ease: EASE }}
                className="mt-2 font-condensed text-[clamp(3rem,7.2vw,5.8rem)] font-extrabold uppercase leading-[0.9] tracking-[-0.02em] text-[#F6F4EF]"
              >
                Your city,
                <br />
                on your time
              </motion.h1>

              <motion.p
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.52, ease: EASE }}
                className="mt-4 max-w-[490px] text-[15.5px] leading-[1.55] text-[#D7DEE8] sm:text-[17px]"
              >
                Reserve refined sedans, agile electric autos, and swift bikes at the best prices with OTP-verified pickups.
              </motion.p>

              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, delay: 0.6, ease: EASE }}
                className="mt-8 flex flex-col gap-3 sm:flex-row"
              >
                <AppleButton
                  variant="primaryLg"
                  onClick={() => navigate('/login')}
                  className="px-8 text-[15.5px] font-semibold"
                >
                  Book a Ride
                </AppleButton>
                <AppleButton
                  variant="outlineDark"
                  size="lg"
                  onClick={() => navigate('/captain-login')}
                  className="border-[#F6F4EF]/45 text-[#F6F4EF] hover:bg-[#F6F4EF] hover:text-[#111214]"
                >
                  Drive with Cabzy
                </AppleButton>
              </motion.div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* ── SECTION 2: "LET'S GO" Parallax Depth Collage (Warm Cream Canvas) ── */}
      <section
        ref={collageRef}
        className="relative overflow-hidden bg-[#F6F4EF] py-20 sm:py-32 lg:py-40"
      >
        <div className="relative mx-auto flex min-h-[420px] max-w-[1320px] items-center justify-center px-5 sm:min-h-[600px] lg:min-h-[660px]">
          {isDesktop && (
            <>
              <motion.div
                style={{ y: floatLeftY }}
                className="absolute left-6 top-8 w-[220px] lg:left-8 lg:w-[245px] -rotate-[5deg] transition-transform duration-500 ease-out hover:rotate-0"
              >
                <div className="overflow-hidden rounded-[20px] border border-[#D8D3C6] bg-[#EAE6DC] p-2">
                  <img
                    src={fleetSedan}
                    alt="Cabzy Go sedan"
                    className="aspect-[4/3] w-full rounded-[14px] object-contain mix-blend-multiply"
                  />
                </div>
              </motion.div>

              <motion.div
                style={{ y: floatRightY }}
                className="absolute right-6 top-4 w-[210px] lg:right-10 lg:w-[235px] rotate-[6deg] transition-transform duration-500 ease-out hover:rotate-0"
              >
                <div className="overflow-hidden rounded-[20px] border border-[#D8D3C6] bg-[#0F172A]">
                  <img
                    src={heroAppleTaxi}
                    alt="Night boulevard sedan arrival"
                    className="aspect-[4/5] w-full object-cover object-right opacity-92"
                  />
                </div>
              </motion.div>

              <motion.div
                style={{ y: floatBottomLeftY }}
                className="absolute bottom-4 left-16 lg:left-24 w-[210px] rotate-[4deg] transition-transform duration-500 ease-out hover:rotate-0"
              >
                <div className="overflow-hidden rounded-[20px] border border-[#D8D3C6] bg-[#EAE6DC] p-2">
                  <img
                    src={fleetAuto}
                    alt="Cabzy Auto electric pod"
                    className="aspect-[4/3] w-full rounded-[14px] object-contain mix-blend-multiply"
                  />
                </div>
              </motion.div>

              <motion.div
                style={{ y: floatBottomRightY }}
                className="absolute bottom-2 right-16 lg:right-24 w-[215px] -rotate-[4deg] transition-transform duration-500 ease-out hover:rotate-0"
              >
                <div className="overflow-hidden rounded-[20px] border border-[#D8D3C6] bg-[#EAE6DC] p-2">
                  <img
                    src={fleetBike}
                    alt="Cabzy Bike commuter motorcycle"
                    className="aspect-[4/3] w-full rounded-[14px] object-contain mix-blend-multiply"
                  />
                </div>
              </motion.div>
            </>
          )}

          <div className="relative z-10 max-w-[660px] text-center">
            <p className="font-serif italic text-[24px] text-[#0066CC] sm:text-[30px]">
              Arrivals, elevated
            </p>
            <h2 className="mt-1 font-condensed text-[clamp(4.4rem,14vw,11rem)] font-extrabold uppercase leading-[0.82] tracking-[-0.03em] text-[#111214]">
              Let&apos;s go
            </h2>
            <p className="mx-auto mt-5 max-w-[460px] text-[16px] leading-[1.6] text-[#5F5E59] sm:text-[18px]">
              Designed to feel effortless from the moment you open the app to the quiet click of the door at your destination.
            </p>

            {!isDesktop && (
              <div className="mt-8 grid grid-cols-3 gap-3">
                {[
                  { src: fleetSedan, alt: 'Cabzy Go sedan' },
                  { src: fleetAuto, alt: 'Cabzy Auto electric pod' },
                  { src: fleetBike, alt: 'Cabzy Bike commuter motorcycle' },
                ].map((item) => (
                  <div
                    key={item.alt}
                    className="overflow-hidden rounded-[16px] border border-[#D8D3C6] bg-[#EAE6DC] p-1.5"
                  >
                    <img
                      src={item.src}
                      alt={item.alt}
                      className="aspect-[4/3] w-full object-contain mix-blend-multiply"
                    />
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* ── SECTION 3: Scroll-Driven Journey Story (Replaces random circle!) ── */}
      <JourneyStory />

      {/* ── SECTION 4: Horizontal Scroll-Driven Fleet Gallery (#0F172A) ── */}
      <section id="fleet" ref={fleetTrackRef} className="relative bg-[#0F172A] text-[#F6F4EF] lg:h-[150vh]">
        <div className="overflow-hidden py-16 sm:py-20 lg:sticky lg:top-0 lg:flex lg:h-screen lg:flex-col lg:justify-center lg:py-0">
          <div className="mx-auto flex w-full max-w-[1320px] flex-col gap-3 px-5 sm:flex-row sm:items-end sm:justify-between sm:px-8">
            <div>
              <p className="font-mono text-[12px] font-semibold uppercase tracking-[0.14em] text-[#E9C878]">
                Three curated classes
              </p>
              <h2 className="mt-1 font-condensed text-[clamp(3rem,8vw,5.5rem)] font-extrabold uppercase leading-[0.88] tracking-[-0.02em] text-[#F6F4EF]">
                The Fleet
              </h2>
            </div>
            <p className="max-w-[360px] text-[14.5px] leading-relaxed text-[#CBD5E1]">
              Three curated classes designed for comfort, value, and speed — always at the best prices for every trip.
            </p>
          </div>

          <motion.div
            style={isDesktop ? { x: fleetTranslateX } : undefined}
            className="mx-auto mt-10 flex w-full max-w-[1320px] gap-6 overflow-x-auto px-5 pb-4 no-scrollbar snap-x snap-mandatory lg:mt-12 lg:overflow-visible lg:px-8 lg:pb-0"
          >
            {VEHICLE_CATALOG.map((vehicle, idx) => {
              const seats =
                vehicle.key === 'car' ? '4 or 6 seats' : vehicle.key === 'auto' ? '3 seats' : '1 seat'
              const tiltClass =
                idx === 1 ? 'lg:rotate-[1.2deg]' : idx === 0 ? 'lg:-rotate-[1.2deg]' : 'lg:-rotate-[0.6deg]'

              return (
                <article
                  key={vehicle.key}
                  className={`snap-center shrink-0 w-[82vw] max-w-[380px] sm:w-[360px] lg:w-[400px] overflow-hidden rounded-[22px] border border-white/[0.12] bg-[#182235] transition-transform duration-500 ease-out hover:rotate-0 hover:-translate-y-1.5 ${tiltClass}`}
                >
                  <div className="flex aspect-[4/3] items-center justify-center bg-[#F6F4EF] p-5">
                    <img
                      src={vehicle.image}
                      alt={vehicle.name}
                      className="h-full w-full object-contain mix-blend-multiply drop-shadow-[3px_6px_20px_rgba(0,0,0,0.18)]"
                    />
                  </div>
                  <div className="p-6 sm:p-7">
                    <div className="flex items-start justify-between gap-3">
                      <h3 className="font-serif text-[34px] leading-none text-[#F6F4EF] sm:text-[36px]">
                        {vehicle.name}
                      </h3>
                      <span className="shrink-0 rounded-full border border-white/15 px-3 py-1 font-mono text-[11.5px] text-[#E2E8F0]">
                        {seats}
                      </span>
                    </div>
                    <p className="mt-3 text-[14.5px] leading-relaxed text-[#CBD5E1]">
                      {vehicle.tagline}
                    </p>
                    <div className="mt-6 flex items-center justify-between border-t border-white/[0.12] pt-4">
                      <span className="font-mono text-[13px] text-[#E9C878]">
                        Best prices guaranteed
                      </span>
                      <Link
                        to="/login"
                        className="text-[13.5px] font-medium text-[#F6F4EF] underline decoration-white/30 underline-offset-4 transition-colors hover:decoration-[#E9C878]"
                      >
                        Book now
                      </Link>
                    </div>
                  </div>
                </article>
              )
            })}
          </motion.div>
        </div>
      </section>

      {/* ── SECTION 5: Sky Mist Asymmetric Split + Best Prices Showcase (#E6EEF6) ── */}
      <section id="fares" className="bg-[#E6EEF6] py-20 text-[#111214] sm:py-28 lg:py-32">
        <div className="mx-auto grid max-w-[1320px] grid-cols-1 items-center gap-12 px-5 sm:px-8 lg:grid-cols-12 lg:gap-14">
          <div className="lg:col-span-6">
            <p className="font-mono text-[12px] font-semibold uppercase tracking-[0.14em] text-[#0066CC]">
              Best Prices
            </p>
            <h2 className="mt-2 font-condensed text-[clamp(2.8rem,7vw,5.2rem)] font-extrabold uppercase leading-[0.88] tracking-[-0.02em] text-[#111214]">
              Always the best price
              <span className="block pl-0 sm:pl-8 text-[#0066CC]">before you move</span>
            </h2>
            <p className="mt-5 max-w-[470px] text-[16px] leading-[1.6] text-[#455061]">
              Pick a route and ride class to see our best upfront price. Simple, honest, and easy on your wallet on every ride.
            </p>

            <div className="mt-7 flex flex-wrap gap-2">
              {SAMPLE_ROUTES.map((route, idx) => (
                <button
                  key={route.destination}
                  type="button"
                  onClick={() => setRouteIndex(idx)}
                  className={`relative rounded-full px-4 py-2 text-[13px] font-medium transition-colors ${
                    routeIndex === idx ? 'text-[#F6F4EF]' : 'border border-[#C9D6E3] bg-[#F6F4EF] text-[#111214] hover:bg-white'
                  }`}
                >
                  {routeIndex === idx && (
                    <motion.span
                      layoutId="sky-route-chip"
                      transition={SPRING}
                      className="absolute inset-0 rounded-full bg-[#0F172A]"
                    />
                  )}
                  <span className="relative z-10">{route.origin} → {route.destination}</span>
                </button>
              ))}
            </div>

            <div className="mt-5 rounded-[20px] border border-[#C9D6E3] bg-[#FAF9F6] p-5">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="relative grid grid-cols-3 rounded-full bg-[#E6EEF6] p-1">
                  {VEHICLE_CATALOG.map((v) => (
                    <button
                      key={v.key}
                      type="button"
                      onClick={() => setVehicleKey(v.key)}
                      className={`relative z-10 h-9 px-3.5 sm:px-4 rounded-full text-[13px] font-semibold transition-colors ${
                        vehicleKey === v.key ? 'text-[#111214]' : 'text-[#526074]'
                      }`}
                    >
                      {vehicleKey === v.key && (
                        <motion.span
                          layoutId="sky-vehicle-pill"
                          transition={SPRING}
                          className="absolute inset-0 -z-10 rounded-full border border-black/[0.06] bg-white"
                        />
                      )}
                      {v.shortName}
                    </button>
                  ))}
                </div>

                <div className="text-left sm:text-right">
                  <p className="text-[11.5px] font-medium uppercase tracking-[0.08em] text-[#0066CC]">
                    Best Price · {activeVehicle.name}
                  </p>
                  <div className="text-[30px] font-semibold tracking-[-0.025em] text-[#111214] sm:text-[32px]">
                    <FareOdometer value={bestPrice} />
                  </div>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-2 border-t border-[#DDE6F0] pt-3.5 text-[13px] text-[#455061] sm:grid-cols-3">
                {[
                  'Best everyday prices',
                  'Shown before you book',
                  'No hidden surprises',
                ].map((point) => (
                  <div key={point} className="flex items-center gap-1.5">
                    <Check className="h-3.5 w-3.5 shrink-0 text-[#0066CC]" />
                    <span>{point}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-7">
              <AppleButton variant="primaryLg" onClick={() => navigate('/signup')}>
                Book This Experience
              </AppleButton>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="stage-tilt-3d rounded-[24px] border border-[#C9D6E3] bg-[#FAF9F6] p-4 sm:p-6">
              <InteractiveRoutePreview
                origin={activeRoute.origin}
                destination={activeRoute.destination}
                distance={`${activeRoute.distanceKm} km`}
                eta={`${activeRoute.durationMin} min`}
              />
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 px-1 text-[12.5px] text-[#526074]">
                <span>Simple best prices — confirmed upfront before every ride</span>
                <span className="font-mono font-semibold text-[#111214]">{activeVehicle.name}</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── SECTION 6: Perforated Boarding-Pass Flip Cards (Responsive 1→2→3 col!) ── */}
      <section id="trust" className="bg-[#E6EEF6] pb-20 pt-6 text-[#111214] sm:pb-28 lg:pb-32">
        <div className="mx-auto max-w-[1320px] px-5 sm:px-8">
          <div className="mb-12 flex flex-col gap-2 text-center">
            <p className="font-serif italic text-[24px] text-[#0066CC] sm:text-[28px]">
              Every detail considered
            </p>
            <h2 className="font-condensed text-[clamp(3rem,7.5vw,5.4rem)] font-extrabold uppercase leading-[0.88] tracking-[-0.02em] text-[#111214]">
              Built for trust
            </h2>
            <p className="mx-auto mt-2 max-w-[460px] text-[15px] text-[#526074]">
              Click any pass below to flip it and inspect how Cabzy protects every trip.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            <TicketFlipCard
              number="PASS 01"
              eyebrow="Verification"
              title="6-Digit OTP"
              frontBody="Transit stays locked until your captain verifies your unique pickup code."
              frontHint="Try live demo"
              bgColor="#0F172A"
              textColor="#F6F4EF"
              accentColor="#E9C878"
              notchColor="#E6EEF6"
              backTitle="Interactive OTP"
              backContent={
                <div className="space-y-4">
                  <p className="text-center text-[13px] text-[#5F5E59]">
                    Enter any 6 digits to test verification
                  </p>
                  <OtpInput
                    value={demoOtp}
                    onChange={setDemoOtp}
                    success={demoVerified}
                    tone="light"
                    compact
                  />
                  {demoVerified && (
                    <div className="text-center">
                      <button
                        type="button"
                        onClick={() => setDemoOtp('')}
                        className="text-[12.5px] font-medium text-[#0066CC] hover:underline"
                      >
                        Reset demo
                      </button>
                    </div>
                  )}
                </div>
              }
            />

            <TicketFlipCard
              number="PASS 02"
              eyebrow="Telemetry"
              title="Live Tracking"
              frontBody="Follow your assigned captain on the map with zero manual page refreshes."
              frontHint="How it works"
              bgColor="#E3BE6A"
              textColor="#111214"
              accentColor="#0F172A"
              notchColor="#E6EEF6"
              backTitle="WebSocket Channel"
              backContent={
                <div className="space-y-3 text-[13.5px] text-[#3A3935]">
                  <p>
                    Captain GPS coordinates stream through JWT-authenticated Socket.IO rooms directly to the active rider.
                  </p>
                  <div className="space-y-1 rounded-[12px] bg-[#EAE6DC] p-3 font-mono text-[11.5px]">
                    <div>Auth: JWT + Role Check</div>
                    <div>Event: captain-location-updated</div>
                    <div>Disconnect: Auto-cleanup</div>
                  </div>
                </div>
              }
            />

            <TicketFlipCard
              number="PASS 03"
              eyebrow="Dispatch"
              title="Fair Routing"
              frontBody="Haversine radius matching pairs nearby captains fast while keeping 75% net share."
              frontHint="See breakdown"
              bgColor="#0066CC"
              textColor="#F6F4EF"
              accentColor="#E9C878"
              notchColor="#E6EEF6"
              className="md:col-span-2 lg:col-span-1"
              backTitle="Transparent Split"
              backContent={
                <div className="space-y-3 text-[13.5px] text-[#3A3935]">
                  <p>
                    Atomic confirmation prevents double-acceptance races between captains.
                  </p>
                  <div className="space-y-1.5 rounded-[12px] bg-[#EAE6DC] p-3 text-[13px]">
                    <div className="flex justify-between">
                      <span>Captain share</span>
                      <span className="font-mono font-semibold text-[#111214]">75%</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Platform fee</span>
                      <span className="font-mono font-semibold text-[#111214]">25%</span>
                    </div>
                  </div>
                </div>
              }
            />
          </div>
        </div>
      </section>

      {/* ── SECTION 7: Dual Tilted Editorial Poster Cards (#F6F4EF) ── */}
      <section className="bg-[#F6F4EF] py-20 sm:py-28 lg:py-32">
        <div className="mx-auto grid max-w-[1200px] grid-cols-1 gap-8 px-5 sm:px-8 md:grid-cols-2">
          <motion.article
            whileHover={{ rotate: 0, y: -6 }}
            transition={{ duration: 0.4, ease: EASE }}
            className="flex min-h-[360px] flex-col justify-between rounded-[24px] bg-[#E9C878] p-8 text-[#111214] md:-rotate-[2deg] sm:p-10"
          >
            <div>
              <p className="font-mono text-[12px] font-semibold uppercase tracking-[0.14em] opacity-70">
                For Riders
              </p>
              <h3 className="mt-4 font-serif text-[44px] leading-[0.98] tracking-[-0.02em] sm:text-[54px]">
                Arrive without the noise.
              </h3>
              <p className="mt-4 max-w-[380px] text-[15.5px] leading-relaxed opacity-80">
                One clean screen for pickup, our best upfront prices, private OTP verification, and simple trip receipts.
              </p>
            </div>
            <div className="mt-8">
              <AppleButton variant="dark" size="lg" onClick={() => navigate('/signup')}>
                Book a Ride
              </AppleButton>
            </div>
          </motion.article>

          <motion.article
            whileHover={{ rotate: 0, y: -6 }}
            transition={{ duration: 0.4, ease: EASE }}
            className="flex min-h-[360px] flex-col justify-between rounded-[24px] bg-[#0F172A] p-8 text-[#F6F4EF] md:rotate-[2deg] sm:p-10"
          >
            <div>
              <p className="font-mono text-[12px] font-semibold uppercase tracking-[0.14em] text-[#E9C878]">
                For Captains
              </p>
              <h3 className="mt-4 font-serif text-[44px] leading-[0.98] tracking-[-0.02em] sm:text-[54px]">
                Drive on your own terms.
              </h3>
              <p className="mt-4 max-w-[380px] text-[15.5px] leading-relaxed text-[#CBD5E1]">
                Go online with one switch, choose Car (4 or 6 seats), Auto (3 seats), or Bike (1 seat), and keep 75% of every fare.
              </p>
            </div>
            <div className="mt-8">
              <AppleButton
                variant="primaryLg"
                onClick={() => navigate('/captain-signup')}
              >
                Become a Captain
              </AppleButton>
            </div>
          </motion.article>
        </div>
      </section>

      {/* ── SECTION 7.5: 5-Star Reviews & Experiences (Riders & Captains) ── */}
      <section id="reviews" className="bg-[#FAF9F6] py-20 text-[#111214] sm:py-28">
        <div className="mx-auto max-w-[1320px] px-5 sm:px-8">
          <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="font-mono text-[12px] font-semibold uppercase tracking-[0.14em] text-[#0066CC]">
                5-Star Experiences
              </p>
              <h2 className="mt-2 font-condensed text-[clamp(2.8rem,7vw,5rem)] font-extrabold uppercase leading-[0.88] tracking-[-0.02em]">
                Loved by riders
                <span className="block text-[#0066CC]">&amp; captains</span>
              </h2>
            </div>

            <div className="flex flex-col items-start gap-3 md:items-end">
              <div className="inline-flex items-center gap-2.5 rounded-full border border-[#D8D3C6] bg-[#F6F4EF] px-4 py-2">
                <div className="flex items-center gap-0.5" aria-label="5 out of 5 stars">
                  {[0, 1, 2, 3, 4].map((idx) => (
                    <Star key={idx} className="h-4 w-4 fill-[#E5A000] text-[#E5A000]" />
                  ))}
                </div>
                <span className="font-mono text-[13px] font-semibold text-[#111214]">4.9 / 5</span>
                <span className="text-[12.5px] text-[#5F5E59]">Community rating</span>
              </div>

              <div className="inline-flex rounded-full border border-[#D8D3C6] bg-[#F6F4EF] p-1">
                {REVIEW_FILTERS.map((f) => (
                  <button
                    key={f.key}
                    type="button"
                    onClick={() => setReviewFilter(f.key)}
                    className={`relative rounded-full px-4 py-1.5 text-[13px] font-semibold transition-colors ${
                      reviewFilter === f.key ? 'text-[#F6F4EF]' : 'text-[#5F5E59] hover:text-[#111214]'
                    }`}
                  >
                    {reviewFilter === f.key && (
                      <motion.span
                        layoutId="review-filter-pill"
                        transition={SPRING}
                        className="absolute inset-0 rounded-full bg-[#0F172A]"
                      />
                    )}
                    <span className="relative z-10">{f.label}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {visibleReviews.map((review) => {
              const isCaptain = review.role === 'captain'
              return (
                <motion.article
                  key={review.id}
                  layout
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3, ease: EASE }}
                  className={`flex flex-col justify-between rounded-[22px] border p-6 ${
                    isCaptain
                      ? 'border-[#0F172A]/12 bg-[#0F172A] text-[#F6F4EF]'
                      : 'border-[#D8D3C6] bg-[#F6F4EF] text-[#111214]'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-0.5" aria-label="5 stars">
                        {[0, 1, 2, 3, 4].map((idx) => (
                          <Star
                            key={idx}
                            className={`h-4 w-4 ${
                              isCaptain
                                ? 'fill-[#E9C878] text-[#E9C878]'
                                : 'fill-[#E5A000] text-[#E5A000]'
                            }`}
                          />
                        ))}
                      </div>
                      <span
                        className={`rounded-full px-2.5 py-0.5 font-mono text-[10.5px] font-semibold uppercase tracking-[0.08em] ${
                          isCaptain
                            ? 'bg-[#E9C878]/18 text-[#E9C878]'
                            : 'bg-[#0066CC]/12 text-[#0066CC]'
                        }`}
                      >
                        {isCaptain ? 'Captain' : 'Rider'}
                      </span>
                    </div>

                    <p
                      className={`mt-4 text-[15px] leading-[1.6] ${
                        isCaptain ? 'text-[#E2E8F0]' : 'text-[#2D2C28]'
                      }`}
                    >
                      &ldquo;{review.quote}&rdquo;
                    </p>
                  </div>

                  <div
                    className={`mt-6 flex items-center gap-3 border-t pt-4 ${
                      isCaptain ? 'border-white/[0.12]' : 'border-[#D8D3C6]'
                    }`}
                  >
                    <span
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[13px] font-semibold ${
                        isCaptain ? 'bg-[#E9C878] text-[#111214]' : 'bg-[#0F172A] text-[#F6F4EF]'
                      }`}
                    >
                      {review.initials}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-[14px] font-semibold">{review.name}</p>
                      <p
                        className={`truncate text-[12px] ${
                          isCaptain ? 'text-[#94A3B8]' : 'text-[#5F5E59]'
                        }`}
                      >
                        {review.tier} · {review.city}
                      </p>
                    </div>
                  </div>
                </motion.article>
              )
            })}
          </div>
        </div>
      </section>

      {/* ── SECTION 8: Heritage Taxi Checkered Ribbon + Smooth Marquee ── */}
      <section className="overflow-hidden bg-[#EAE6DC]">
        <div className="checker-ribbon h-[20px] w-full opacity-90" aria-hidden="true" />
        <div className="py-7">
          <div className="editorial-marquee flex w-max items-center gap-10 whitespace-nowrap">
            {[...MARQUEE_ITEMS, ...MARQUEE_ITEMS, ...MARQUEE_ITEMS].map((item, idx) => (
              <span
                key={`${item}-${idx}`}
                className="flex items-center gap-10 font-condensed text-[28px] font-bold uppercase tracking-[0.02em] text-[#111214] sm:text-[36px]"
              >
                <span>{item}</span>
                <span className="h-2.5 w-2.5 rounded-full bg-[#0066CC]" aria-hidden="true" />
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* ── SECTION 9: Seamless Curved Wave Footer ── */}
      <footer className="relative bg-[#0F172A] text-[#F6F4EF]">
        <div className="pointer-events-none relative -mt-1 -mb-[2px] w-full bg-[#EAE6DC]">
          <svg viewBox="0 0 1440 110" preserveAspectRatio="none" className="block h-[60px] w-full sm:h-[95px]">
            <path d="M0 78 C360 0 980 128 1440 24 L1440 112 L0 112 Z" fill="#0F172A" />
          </svg>
        </div>

        <div className="mx-auto max-w-[1320px] px-5 pb-12 pt-10 sm:px-8 sm:pt-14">
          <div className="flex flex-col items-center text-center">
            <p className="font-serif italic text-[24px] text-[#E9C878] sm:text-[28px]">
              Ready when you are
            </p>
            <Link
              to="/signup"
              className="mt-5 inline-flex items-center justify-center rounded-full border-2 border-dashed border-[#F6F4EF]/45 px-10 py-5 font-condensed text-[clamp(2rem,5.5vw,3.8rem)] font-extrabold uppercase leading-none tracking-[0.02em] text-[#F6F4EF] transition-colors duration-200 hover:border-[#E9C878] hover:text-[#E9C878]"
            >
              Start Your Journey
            </Link>
          </div>

          <div className="mt-16 grid grid-cols-1 gap-8 border-t border-white/[0.12] pt-10 sm:grid-cols-3">
            <div>
              <h4 className="font-mono text-[11.5px] font-semibold uppercase tracking-[0.14em] text-[#94A3B8]">
                Ride
              </h4>
              <ul className="mt-3 space-y-2 text-[14.5px] text-[#E2E8F0]">
                <li><Link to="/login" className="hover:text-[#E9C878]">Rider Sign In</Link></li>
                <li><Link to="/signup" className="hover:text-[#E9C878]">Create Account</Link></li>
                <li><a href="#fleet" className="hover:text-[#E9C878]">Explore Fleet</a></li>
              </ul>
            </div>

            <div>
              <h4 className="font-mono text-[11.5px] font-semibold uppercase tracking-[0.14em] text-[#94A3B8]">
                Drive
              </h4>
              <ul className="mt-3 space-y-2 text-[14.5px] text-[#E2E8F0]">
                <li><Link to="/captain-login" className="hover:text-[#E9C878]">Captain Sign In</Link></li>
                <li><Link to="/captain-signup" className="hover:text-[#E9C878]">Register Vehicle</Link></li>
                <li><a href="#fares" className="hover:text-[#E9C878]">Best Prices</a></li>
                <li><a href="#reviews" className="hover:text-[#E9C878]">Reviews</a></li>
              </ul>
            </div>

            <div>
              <h4 className="font-mono text-[11.5px] font-semibold uppercase tracking-[0.14em] text-[#94A3B8]">
                Cabzy
              </h4>
              <p className="mt-3 max-w-[260px] text-[14px] leading-relaxed text-[#CBD5E1]">
                Cars, electric autos, and bikes unified in one calm mobility platform.
              </p>
            </div>
          </div>

          <div className="mt-12 overflow-hidden border-t border-white/[0.08] pt-8 text-center select-none">
            <span className="font-condensed text-[clamp(4rem,16vw,12rem)] font-extrabold uppercase leading-[0.8] tracking-[-0.03em] text-outline-light">
              Cabzy
            </span>
          </div>

          <div className="mt-6 flex flex-col items-center justify-between gap-2 text-[12px] text-[#94A3B8] sm:flex-row">
            <span>© {new Date().getFullYear()} Cabzy Inc.</span>
            <span>All rights reserved.</span>
          </div>
        </div>
      </footer>
    </div>
  )
}
