import { useCallback, useContext, useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { History, LogOut } from 'lucide-react'
import { api, getStoredToken } from '@/lib/api'
import { SocketContext } from '@/context/SocketContext'
import { CaptainDataContext } from '@/context/CaptainContext'
import { useToast } from '@/context/ToastContext'
import { getErrorMessage } from '@/lib/utils'
import { triggerRideAlert } from '@/lib/alerts'
import { CabzyLogo } from '@/components/mobility/CabzyBrand'
import Avatar from '@/components/mobility/Avatar'
import NotificationBell from '@/components/mobility/NotificationBell'
import LiveTracking from '@/components/LiveTracking'
import CaptainDetails from '@/components/CaptainDetails'
import RidePopUp from '@/components/RidePopUp'
import ConfirmRidePopUp from '@/components/ConfirmRidePopUp'

export default function CaptainHome() {
  const navigate = useNavigate()
  const { socket, connected, emitJoin } = useContext(SocketContext)
  const { captain, setCaptain } = useContext(CaptainDataContext)
  const toast = useToast()

  const [isOnline, setIsOnline] = useState(captain?.status === 'active')
  const [toggling, setToggling] = useState(false)
  const [stats, setStats] = useState(null)
  const [statsLoading, setStatsLoading] = useState(true)

  const [incomingRide, setIncomingRide] = useState(null)
  const [activeRide, setActiveRide] = useState(null)
  const [accepting, setAccepting] = useState(false)

  const watchIdRef = useRef(null)

  const loadStats = useCallback(() => {
    setStatsLoading(true)
    api
      .get('/captains/stats')
      .then((res) => setStats(res.data))
      .catch(() => {})
      .finally(() => setStatsLoading(false))
  }, [])

  // Join socket room
  useEffect(() => {
    if (captain?._id) {
      emitJoin('captain', captain._id)
    }
  }, [captain?._id, connected, emitJoin])

  // Load real stats & restore active accepted/ongoing ride on mount
  useEffect(() => {
    loadStats()
    let active = true
    api
      .get('/rides/captain/active')
      .then((res) => {
        if (!active || !res.data?.ride) return
        const existing = res.data.ride
        if (existing.status === 'ongoing') {
          navigate('/captain-riding', { state: { ride: existing }, replace: true })
        } else if (existing.status === 'accepted') {
          setActiveRide(existing)
        }
      })
      .catch(() => {})

    return () => {
      active = false
    }
  }, [loadStats, navigate])

  // Start / stop GPS broadcast helper (no watchId in effect deps!)
  const stopLocationBroadcast = useCallback(() => {
    if (watchIdRef.current != null && navigator.geolocation) {
      navigator.geolocation.clearWatch(watchIdRef.current)
      watchIdRef.current = null
    }
  }, [])

  const startLocationBroadcast = useCallback(() => {
    if (!navigator.geolocation || !captain?._id) return
    stopLocationBroadcast()

    const emitPosition = (position) => {
      socket.emit('update-location-captain', {
        userId: captain._id,
        token: getStoredToken(),
        location: {
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        },
      })
    }

    navigator.geolocation.getCurrentPosition(emitPosition, () => {}, {
      enableHighAccuracy: true,
      timeout: 8000,
    })

    watchIdRef.current = navigator.geolocation.watchPosition(
      emitPosition,
      () => {},
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 10000 }
    )
  }, [captain?._id, socket, stopLocationBroadcast])

  useEffect(() => {
    if (isOnline) {
      startLocationBroadcast()
    } else {
      stopLocationBroadcast()
    }
    return stopLocationBroadcast
  }, [isOnline, startLocationBroadcast, stopLocationBroadcast])

  // Socket events for incoming requests, auto-accept & rider cancellation
  useEffect(() => {
    const onNewRide = (data) => {
      setIncomingRide(data)
      triggerRideAlert({
        soundAlerts: captain?.preferences?.soundAlerts !== false,
        vibrationAlerts: captain?.preferences?.vibrationAlerts !== false,
      })
      toast.info('New ride request nearby!')
    }

    const onAutoAccepted = (data) => {
      setActiveRide(data)
      setIncomingRide(null)
      triggerRideAlert({
        soundAlerts: captain?.preferences?.soundAlerts !== false,
        vibrationAlerts: captain?.preferences?.vibrationAlerts !== false,
      })
      toast.success('Ride auto-accepted! Navigate to pickup.')
    }

    const onRideCancelled = (payload) => {
      if (incomingRide && payload?.rideId === incomingRide._id) {
        setIncomingRide(null)
      }
      if (activeRide && payload?.rideId === activeRide._id) {
        setActiveRide(null)
        toast.info('The rider cancelled this trip.')
      }
    }

    socket.on('new-ride', onNewRide)
    socket.on('ride-auto-accepted', onAutoAccepted)
    socket.on('ride-cancelled', onRideCancelled)

    return () => {
      socket.off('new-ride', onNewRide)
      socket.off('ride-auto-accepted', onAutoAccepted)
      socket.off('ride-cancelled', onRideCancelled)
    }
  }, [socket, toast, incomingRide, activeRide, captain?.preferences?.soundAlerts, captain?.preferences?.vibrationAlerts])

  const handleToggleOnline = async (nextState) => {
    setToggling(true)
    try {
      const status = nextState ? 'active' : 'inactive'
      const res = await api.patch('/captains/status', { status })
      setIsOnline(nextState)
      if (res.data?.captain) setCaptain(res.data.captain)
      toast.success(nextState ? 'You are now online and visible to riders.' : 'You are now offline.')
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not update availability status.'))
    } finally {
      setToggling(false)
    }
  }

  const handleAcceptRide = async () => {
    if (!incomingRide?._id) return
    setAccepting(true)
    try {
      const res = await api.post('/rides/confirm', { rideId: incomingRide._id })
      setActiveRide(res.data)
      setIncomingRide(null)
      toast.success('Ride accepted! Meet the rider and verify the 6-digit OTP.')
    } catch (err) {
      toast.error(getErrorMessage(err, 'This ride is no longer available.'))
      setIncomingRide(null)
    } finally {
      setAccepting(false)
    }
  }

  const handleCancelActiveRide = async () => {
    if (!activeRide?._id) return
    try {
      await api.post('/rides/captain/cancel', { rideId: activeRide._id })
      setActiveRide(null)
      toast.info('Ride cancelled.')
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not cancel this ride.'))
    }
  }

  const nightShift = Boolean(captain?.preferences?.nightShiftMode)

  return (
    <div className={`h-dvh-screen relative flex flex-col overflow-hidden text-white lg:flex-row ${nightShift ? 'bg-[#07080a] brightness-[0.94]' : 'bg-obsidian-950'}`}>
      {/* Mobile floating header */}
      <header className="safe-top pointer-events-none fixed inset-x-0 top-0 z-30 flex items-center justify-between px-4 lg:hidden">
        <div className="pointer-events-auto rounded-full border border-white/10 bg-[#1d1d1f] px-3 py-1.5">
          <CabzyLogo tone="dark" size="sm" />
        </div>
        <div className="pointer-events-auto flex items-center gap-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-[#1d1d1f]">
            <NotificationBell role="captain" tone="dark" />
          </div>
          <Link
            to="/captain/history"
            aria-label="Trips and earnings"
            className="flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-[#1d1d1f] text-white transition-transform active:scale-95"
          >
            <History className="h-4 w-4" />
          </Link>
          <Link
            to="/captains/logout"
            aria-label="Sign out"
            className="flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-[#1d1d1f] text-white transition-transform active:scale-95"
          >
            <LogOut className="h-4 w-4" />
          </Link>
          <Link
            to="/captain/account"
            aria-label="Captain account and settings"
            className="rounded-full border border-white/20 transition-transform active:scale-95"
          >
            <Avatar person={captain} fallback="CP" size="md" tone="dark" />
          </Link>
        </div>
      </header>

      {/* Left Docked Captain Console (Desktop) / Bottom Sheet (Mobile) */}
      <section className="order-2 relative z-20 flex w-full flex-col rounded-t-[24px] border-t border-white/[0.1] bg-[#1d1d1f] lg:order-1 lg:h-full lg:w-[420px] lg:shrink-0 lg:rounded-none lg:border-r lg:border-t-0">
        <div className="hidden items-center justify-between border-b border-white/[0.08] px-6 py-4 lg:flex">
          <CabzyLogo tone="dark" size="sm" subtitle="Captain Console" />
          <div className="flex items-center gap-1.5">
            <NotificationBell role="captain" tone="dark" />
            <Link
              to="/captain/history"
              aria-label="Trips and earnings"
              title="Trips & Earnings"
              className="flex h-9 w-9 items-center justify-center rounded-full text-white/60 transition-colors hover:bg-white/[0.08] hover:text-white"
            >
              <History className="h-[18px] w-[18px]" />
            </Link>
            <Link
              to="/captains/logout"
              aria-label="Sign out"
              title="Sign out"
              className="flex h-9 w-9 items-center justify-center rounded-full text-white/60 transition-colors hover:bg-white/[0.08] hover:text-white"
            >
              <LogOut className="h-[18px] w-[18px]" />
            </Link>
            <Link
              to="/captain/account"
              aria-label="Captain account and settings"
              title="Account & Settings"
              className="ml-1 rounded-full transition-transform hover:scale-105"
            >
              <Avatar person={captain} fallback="CP" size="sm" tone="dark" />
            </Link>
          </div>
        </div>

        <div className="flex justify-center pt-2.5 lg:hidden">
          <span className="h-1 w-9 rounded-full bg-white/15" />
        </div>

        <div className="safe-bottom flex-1 overflow-y-auto px-5 pb-6 pt-4 lg:px-6 lg:py-6">
          <CaptainDetails
            isOnline={isOnline}
            toggling={toggling}
            onToggleOnline={handleToggleOnline}
            stats={stats}
            statsLoading={statsLoading}
          />
        </div>
      </section>

      {/* Dark Map Canvas */}
      <div className="order-1 relative flex-1 min-h-[42dvh] lg:order-2 lg:h-full">
        <LiveTracking
          tone="dark"
          pickupCoords={activeRide?.pickupCoords || incomingRide?.pickupCoords}
          destinationCoords={activeRide?.destinationCoords || incomingRide?.destinationCoords}
        />
      </div>

      {/* Incoming Ride Dispatch Sheet */}
      <AnimatePresence>
        {incomingRide && !activeRide && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-[700] bg-black/55"
            />
            <motion.div
              initial={{ y: '100%', opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: '100%', opacity: 0 }}
              transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
              className="safe-bottom fixed inset-x-0 bottom-0 z-[750] mx-auto w-full max-w-[480px] rounded-t-[24px] border border-white/[0.12] bg-[#272729] px-5 pb-6 pt-5 sm:bottom-6 sm:rounded-[24px]"
            >
              <RidePopUp
                ride={incomingRide}
                homeDestination={captain?.preferences?.homeDestination || ''}
                accepting={accepting}
                onAccept={handleAcceptRide}
                onDecline={() => setIncomingRide(null)}
              />
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* OTP Verification Sheet */}
      <AnimatePresence>
        {activeRide && (
          <motion.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
            className="safe-top safe-bottom fixed inset-0 z-[800] overflow-y-auto bg-[#1d1d1f] px-5 py-6 sm:inset-auto sm:right-6 sm:top-6 sm:bottom-6 sm:w-[440px] sm:rounded-[24px] sm:border sm:border-white/[0.12]"
          >
            <ConfirmRidePopUp
              ride={activeRide}
              navigationApp={captain?.preferences?.navigationApp || 'in-app'}
              onStarted={(startedRide) => {
                setActiveRide(null)
                navigate('/captain-riding', { state: { ride: startedRide }, replace: true })
              }}
              onCancel={handleCancelActiveRide}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
