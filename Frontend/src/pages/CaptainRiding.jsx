import { useContext, useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowLeft, ExternalLink, Navigation, Timer } from 'lucide-react'
import { api, getStoredToken } from '@/lib/api'
import { SocketContext } from '@/context/SocketContext'
import { CaptainDataContext } from '@/context/CaptainContext'
import { formatDistance, formatDuration } from '@/lib/utils'
import { getNavigationUrl } from '@/lib/navigation'
import { CabzyLogo } from '@/components/mobility/CabzyBrand'
import SosButton from '@/components/mobility/SosButton'
import LiveTracking from '@/components/LiveTracking'
import FinishRide from '@/components/FinishRide'
import StatusBadge from '@/components/mobility/StatusBadge'
import CabzyLoadingScreen from '@/components/mobility/CabzyLoadingScreen'
import AppleButton from '@/components/apple/AppleButton'
import FareOdometer from '@/components/apple/FareOdometer'

export default function CaptainRiding() {
  const location = useLocation()
  const navigate = useNavigate()
  const { socket, emitJoin } = useContext(SocketContext)
  const { captain } = useContext(CaptainDataContext)

  const [rideData, setRideData] = useState(location.state?.ride || null)
  const [loading, setLoading] = useState(!location.state?.ride)
  const [finishOpen, setFinishOpen] = useState(false)

  useEffect(() => {
    if (captain?._id) {
      emitJoin('captain', captain._id)
    }
  }, [captain?._id, emitJoin])

  // Broadcast live location while in ongoing trip
  useEffect(() => {
    if (!navigator.geolocation || !captain?._id) return undefined
    const id = navigator.geolocation.watchPosition(
      (position) => {
        socket.emit('update-location-captain', {
          userId: captain._id,
          token: getStoredToken(),
          location: {
            lat: position.coords.latitude,
            lng: position.coords.longitude,
          },
        })
      },
      () => {},
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 10000 }
    )
    return () => navigator.geolocation.clearWatch(id)
  }, [captain?._id, socket])

  // Restore ongoing ride on reload
  useEffect(() => {
    if (rideData) return
    let active = true
    api
      .get('/rides/captain/active')
      .then((res) => {
        if (!active) return
        if (res.data?.ride) {
          setRideData(res.data.ride)
        } else {
          navigate('/captain-home', { replace: true })
        }
      })
      .catch(() => {
        if (active) navigate('/captain-home', { replace: true })
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [rideData, navigate])

  if (loading || !rideData) {
    return <CabzyLoadingScreen message="Loading active trip" tone="dark" />
  }

  const navApp = captain?.preferences?.navigationApp || 'in-app'
  const navUrl = navApp !== 'in-app'
    ? getNavigationUrl(navApp, rideData?.destinationCoords, rideData?.destination)
    : null
  const nightShift = Boolean(captain?.preferences?.nightShiftMode)

  return (
    <div className={`h-dvh-screen relative flex flex-col overflow-hidden text-white lg:flex-row ${nightShift ? 'bg-[#07080a] brightness-[0.94]' : 'bg-obsidian-950'}`}>
      {/* Mobile floating top bar */}
      <header className="safe-top pointer-events-none fixed inset-x-0 top-0 z-30 flex items-center justify-between px-4 lg:hidden">
        <div className="pointer-events-auto rounded-full border border-white/10 bg-[#1d1d1f] px-3 py-1.5">
          <CabzyLogo tone="dark" size="sm" />
        </div>
        <Link
          to="/captain-home"
          aria-label="Back to captain dashboard"
          className="pointer-events-auto flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-[#1d1d1f] text-white"
        >
          <ArrowLeft className="h-4 w-4" />
        </Link>
      </header>

      {/* Left Trip Bar */}
      <section className="order-2 z-20 flex w-full flex-col rounded-t-[28px] border-t border-white/10 bg-obsidian-950 shadow-cockpit-dark lg:order-1 lg:h-full lg:w-[400px] lg:shrink-0 lg:rounded-none lg:border-r lg:border-t-0">
        <div className="hidden items-center justify-between border-b border-white/[0.08] px-6 py-4 lg:flex">
          <CabzyLogo tone="dark" size="sm" subtitle="Active Trip" />
          <Link
            to="/captain-home"
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.05] px-3.5 text-[13px] font-medium text-white/80 hover:bg-white/10"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Console
          </Link>
        </div>

        <div className="flex justify-center pt-2.5 lg:hidden">
          <span className="h-1 w-9 rounded-full bg-white/15" />
        </div>

        <div className="safe-bottom flex flex-1 flex-col justify-between gap-5 px-5 pb-6 pt-4 lg:px-6 lg:py-6">
          <div>
            <StatusBadge status="ongoing" label="Trip in progress" tone="dark" />
            <p className="mt-2 font-mono text-[12px] text-white/40">
              Trip ID · {String(rideData?._id || '').slice(-8).toUpperCase()}
            </p>

            <div className="mt-5 grid grid-cols-2 gap-3">
              <div className="rounded-[16px] border border-white/[0.1] bg-[#272729] p-4">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-white/45">
                  <Timer className="h-3.5 w-3.5 text-primary-on-dark" />
                  Duration
                </div>
                <p className="mt-2 font-mono text-[20px] font-semibold text-white tabular">
                  {formatDuration(rideData?.duration)}
                </p>
              </div>
              <div className="rounded-[16px] border border-white/[0.1] bg-[#272729] p-4">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-white/45">
                  <Navigation className="h-3.5 w-3.5 text-primary-on-dark" />
                  Distance
                </div>
                <p className="mt-2 font-mono text-[20px] font-semibold text-white tabular">
                  {formatDistance(rideData?.distance)}
                </p>
              </div>
            </div>

            <div className="mt-3 flex items-center justify-between rounded-2xl border border-white/[0.1] bg-white/[0.04] px-4 py-3.5">
              <span className="text-[13px] text-white/60">Trip fare</span>
              <FareOdometer value={rideData?.fare} className="text-[19px] font-semibold text-primary-on-dark" />
            </div>

            <div className="mt-3 flex items-center gap-2">
              {navUrl && (
                <a
                  href={navUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-full border border-white/15 bg-white/[0.08] px-3.5 text-[13px] font-medium text-primary-on-dark hover:bg-white/[0.12]"
                >
                  <ExternalLink className="h-4 w-4" />
                  Navigate
                </a>
              )}
              <SosButton
                role="captain"
                rideId={rideData?._id}
                coords={rideData?.pickupCoords}
                tone="dark"
              />
            </div>
          </div>

          <AppleButton
            variant="primary"
            size="lg"
            onClick={() => setFinishOpen(true)}
            className="w-full"
          >
            Complete Ride
          </AppleButton>
        </div>
      </section>

      {/* Live Dark Map */}
      <div className="order-1 relative flex-1 min-h-[52dvh] lg:order-2 lg:h-full">
        <LiveTracking
          tone="dark"
          pickupCoords={rideData?.pickupCoords}
          destinationCoords={rideData?.destinationCoords}
        />
      </div>

      {/* Finish Ride Modal/Drawer */}
      <AnimatePresence>
        {finishOpen && (
          <motion.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
            className="safe-top safe-bottom fixed inset-0 z-[800] overflow-y-auto bg-[#1d1d1f] px-5 py-6 sm:inset-auto sm:right-6 sm:top-6 sm:bottom-6 sm:w-[440px] sm:rounded-[24px] sm:border sm:border-white/[0.12]"
          >
            <FinishRide
              ride={rideData}
              onClose={() => setFinishOpen(false)}
              onCompleted={() => navigate('/captain-home', { replace: true })}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
