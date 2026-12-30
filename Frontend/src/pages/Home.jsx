import { useCallback, useContext, useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { Briefcase, History, Home as HomeIcon, LogOut, MapPin, X } from 'lucide-react'
import { api } from '@/lib/api'
import { SocketContext } from '@/context/SocketContext'
import { UserDataContext } from '@/context/UserContext'
import { useToast } from '@/context/ToastContext'
import { DEFAULT_COORDS, getErrorMessage } from '@/lib/utils'
import { getTranslations } from '@/lib/i18n'
import { CabzyLogo } from '@/components/mobility/CabzyBrand'
import Avatar from '@/components/mobility/Avatar'
import NotificationBell from '@/components/mobility/NotificationBell'
import AppleButton from '@/components/apple/AppleButton'
import LiveTracking from '@/components/LiveTracking'
import LocationSearchPanel from '@/components/LocationSearchPanel'
import VehiclePanel from '@/components/VehiclePanel'
import ConfirmRide from '@/components/ConfirmRide'
import LookingForDriver from '@/components/LookingForDriver'
import WaitingForDriver from '@/components/WaitingForDriver'

const SHEET_MOTION = {
  initial: { opacity: 0, y: 16 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: 12 },
  transition: { duration: 0.28, ease: [0.22, 1, 0.36, 1] },
}

export default function Home() {
  const navigate = useNavigate()
  const location = useLocation()
  const { socket, connected, emitJoin } = useContext(SocketContext)
  const { user } = useContext(UserDataContext)
  const toast = useToast()

  // Step machine: idle | search | vehicles | confirm | looking | waiting
  const [step, setStep] = useState('idle')
  const [pickup, setPickup] = useState('')
  const [destination, setDestination] = useState('')
  const [pickupCoords, setPickupCoords] = useState(null)
  const [destinationCoords, setDestinationCoords] = useState(null)
  const [userCoords, setUserCoords] = useState(DEFAULT_COORDS)
  const [captainCoords, setCaptainCoords] = useState(null)
  const [captainEtaMinutes, setCaptainEtaMinutes] = useState(null)

  const [activeField, setActiveField] = useState(null)
  const [suggestions, setSuggestions] = useState([])
  const [searchLoading, setSearchLoading] = useState(false)
  const [locatingCurrent, setLocatingCurrent] = useState(false)

  const [fare, setFare] = useState({})
  const [fareLoading, setFareLoading] = useState(false)
  const [fareError, setFareError] = useState('')
  const [selectedVehicle, setSelectedVehicle] = useState('car')
  const [paymentMethod, setPaymentMethod] = useState(user?.preferences?.defaultPayment || 'cash')
  const [ride, setRide] = useState(null)
  const [creatingRide, setCreatingRide] = useState(false)
  const [cancellingRide, setCancellingRide] = useState(false)

  const debounceRef = useRef(null)
  const t = getTranslations(user?.preferences?.language)
  const savedPlaces = Array.isArray(user?.savedPlaces) ? user.savedPlaces : []

  useEffect(() => {
    if (user?.preferences?.defaultPayment) {
      setPaymentMethod(user.preferences.defaultPayment)
    }
  }, [user?.preferences?.defaultPayment])

  // Pre-fill route if user clicked "Book Again" from Ride History
  useEffect(() => {
    const rebook = location.state?.rebook
    if (!rebook) return
    if (rebook.pickup) setPickup(rebook.pickup)
    if (rebook.destination) setDestination(rebook.destination)
    if (rebook.pickupCoords?.lat != null) setPickupCoords(rebook.pickupCoords)
    if (rebook.destinationCoords?.lat != null) setDestinationCoords(rebook.destinationCoords)
  }, [location.state])

  // Join realtime room once user profile is ready
  useEffect(() => {
    if (user?._id) {
      emitJoin('user', user._id)
    }
  }, [user?._id, connected, emitJoin])

  // Restore active ride on refresh so users never lose track of an in-progress booking
  useEffect(() => {
    let active = true
    api
      .get('/rides/active')
      .then((res) => {
        if (!active || !res.data?.ride) return
        const activeRide = res.data.ride
        setRide(activeRide)
        setPickup(activeRide.pickup || '')
        setDestination(activeRide.destination || '')
        if (activeRide.pickupCoords?.lat != null) setPickupCoords(activeRide.pickupCoords)
        if (activeRide.destinationCoords?.lat != null) setDestinationCoords(activeRide.destinationCoords)
        if (activeRide.vehicleType) setSelectedVehicle(activeRide.vehicleType)

        if (activeRide.status === 'ongoing') {
          navigate('/riding', { state: { ride: activeRide }, replace: true })
        } else if (activeRide.status === 'accepted') {
          setStep('waiting')
        } else if (activeRide.status === 'pending') {
          setStep('looking')
        }
      })
      .catch(() => {
        // Non-fatal; user stays on booking view
      })

    return () => {
      active = false
    }
  }, [navigate])

  // Socket event lifecycle with proper cleanup
  useEffect(() => {
    const onRideConfirmed = (confirmedRide) => {
      setRide(confirmedRide)
      setCaptainEtaMinutes(null)
      if (confirmedRide?.captain?.location?.lat != null) {
        setCaptainCoords(confirmedRide.captain.location)
      }
      setStep('waiting')
      toast.success('Captain assigned! Share your pickup OTP after boarding.')
    }

    const onRideStarted = (startedRide) => {
      toast.success('Your trip has started. Have a safe ride.')
      navigate('/riding', { state: { ride: startedRide }, replace: true })
    }

    const onRideCancelled = (payload) => {
      if (payload?.cancelledBy === 'captain') {
        toast.info('Your captain cancelled this ride. You can request another ride anytime.')
      }
      setRide(null)
      setCaptainCoords(null)
      setCaptainEtaMinutes(null)
      setStep('idle')
    }

    const onRideExpired = (payload) => {
      toast.info(payload?.reason || 'No captains accepted in time. Please try again.')
      setRide(null)
      setCaptainCoords(null)
      setCaptainEtaMinutes(null)
      setStep('idle')
    }

    const onCaptainLocation = (payload) => {
      if (payload?.location?.lat != null && payload?.location?.lng != null) {
        setCaptainCoords(payload.location)
      }
      if (typeof payload?.etaMinutes === 'number' && Number.isFinite(payload.etaMinutes)) {
        setCaptainEtaMinutes(payload.etaMinutes)
      }
    }

    socket.on('ride-confirmed', onRideConfirmed)
    socket.on('ride-started', onRideStarted)
    socket.on('ride-cancelled', onRideCancelled)
    socket.on('ride-expired', onRideExpired)
    socket.on('captain-location-updated', onCaptainLocation)

    return () => {
      socket.off('ride-confirmed', onRideConfirmed)
      socket.off('ride-started', onRideStarted)
      socket.off('ride-cancelled', onRideCancelled)
      socket.off('ride-expired', onRideExpired)
      socket.off('captain-location-updated', onCaptainLocation)
    }
  }, [socket, navigate, toast])

  // Debounced suggestion lookup
  const fetchSuggestions = useCallback(
    (value) => {
      if (debounceRef.current) window.clearTimeout(debounceRef.current)

      const trimmed = value.trim()
      if (trimmed.length < 3) {
        setSuggestions([])
        setSearchLoading(false)
        return
      }

      setSearchLoading(true)
      debounceRef.current = window.setTimeout(async () => {
        try {
          const response = await api.get('/maps/get-suggestions', {
            params: {
              input: trimmed,
              latitude: userCoords.lat,
              longitude: userCoords.lng,
            },
          })
          setSuggestions(Array.isArray(response.data) ? response.data : [])
        } catch {
          setSuggestions([])
        } finally {
          setSearchLoading(false)
        }
      }, 300)
    },
    [userCoords.lat, userCoords.lng]
  )

  useEffect(() => () => {
    if (debounceRef.current) window.clearTimeout(debounceRef.current)
  }, [])

  const handlePickupChange = (e) => {
    const val = e.target.value
    setPickup(val)
    setPickupCoords(null)
    setActiveField('pickup')
    setStep('search')
    fetchSuggestions(val)
  }

  const handleDestinationChange = (e) => {
    const val = e.target.value
    setDestination(val)
    setDestinationCoords(null)
    setActiveField('destination')
    setStep('search')
    fetchSuggestions(val)
  }

  const handleSelectSuggestion = (item) => {
    const label = item.title || item.address
    if (activeField === 'pickup') {
      setPickup(label)
      if (item.position?.lat != null) setPickupCoords(item.position)
      setSuggestions([])
      if (!destination.trim()) {
        setActiveField('destination')
      } else {
        setStep('idle')
      }
    } else {
      setDestination(label)
      if (item.position?.lat != null) setDestinationCoords(item.position)
      setSuggestions([])
      setStep('idle')
    }
  }

  const handleUseCurrentLocation = () => {
    if (!navigator.geolocation) {
      toast.error('Geolocation is not supported by your browser.')
      return
    }
    setLocatingCurrent(true)
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = { lat: pos.coords.latitude, lng: pos.coords.longitude }
        setUserCoords(coords)
        setPickupCoords(coords)
        setPickup(`${coords.lat.toFixed(4)}, ${coords.lng.toFixed(4)}`)
        setSuggestions([])
        setActiveField('destination')
        setLocatingCurrent(false)
        toast.success('Current GPS location selected as pickup.')
      },
      () => {
        setLocatingCurrent(false)
        toast.error('Location access denied. Please type your pickup address.')
      },
      { enableHighAccuracy: true, timeout: 8000 }
    )
  }

  const resolveCoords = async (address, cachedCoords) => {
    if (cachedCoords?.lat != null && cachedCoords?.lng != null) {
      return cachedCoords
    }
    const res = await api.get('/maps/get-coordinates', { params: { address } })
    return res.data
  }

  const handleFindTrip = async (e) => {
    e?.preventDefault()
    if (pickup.trim().length < 3 || destination.trim().length < 3) {
      toast.error('Please enter both a pickup location and a destination.')
      return
    }

    setStep('vehicles')
    setFareLoading(true)
    setFareError('')
    try {
      const [pCoords, dCoords] = await Promise.all([
        resolveCoords(pickup.trim(), pickupCoords),
        resolveCoords(destination.trim(), destinationCoords),
      ])
      setPickupCoords(pCoords)
      setDestinationCoords(dCoords)

      const res = await api.get('/rides/get-fare', {
        params: {
          pickup: `${pCoords.lat},${pCoords.lng}`,
          destination: `${dCoords.lat},${dCoords.lng}`,
        },
      })
      setFare(res.data || {})
    } catch (err) {
      setFareError(getErrorMessage(err, 'Could not estimate fares for this route.'))
    } finally {
      setFareLoading(false)
    }
  }

  const handleCreateRide = async () => {
    if (!selectedVehicle) return
    setCreatingRide(true)
    try {
      const [pCoords, dCoords] = await Promise.all([
        resolveCoords(pickup.trim(), pickupCoords),
        resolveCoords(destination.trim(), destinationCoords),
      ])
      setPickupCoords(pCoords)
      setDestinationCoords(dCoords)

      const res = await api.post('/rides/create', {
        pickup: `${pCoords.lat},${pCoords.lng}`,
        destination: `${dCoords.lat},${dCoords.lng}`,
        vehicleType: selectedVehicle,
        paymentMethod,
      })
      setRide(res.data)
      setStep('looking')
      toast.success('Ride request sent to nearby captains.')
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not create ride request. Please retry.'))
    } finally {
      setCreatingRide(false)
    }
  }

  const handleCancelRide = async () => {
    if (!ride?._id) {
      setStep('idle')
      return
    }
    setCancellingRide(true)
    try {
      await api.post('/rides/cancel', { rideId: ride._id })
      setRide(null)
      setCaptainCoords(null)
      setCaptainEtaMinutes(null)
      setStep('idle')
      toast.info('Ride request cancelled.')
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not cancel this ride.'))
    } finally {
      setCancellingRide(false)
    }
  }

  const handleSelectSavedPlace = (place) => {
    const addr = place.address || place.label
    if (activeField === 'pickup' || (!pickup.trim() && destination.trim())) {
      setPickup(addr)
      setPickupCoords(place.coords?.lat != null ? place.coords : null)
      if (!destination.trim()) setActiveField('destination')
    } else {
      setDestination(addr)
      setDestinationCoords(place.coords?.lat != null ? place.coords : null)
    }
    setSuggestions([])
    setStep('idle')
    toast.info(`Selected saved place: ${place.label}`)
  }

  const activeQuery = activeField === 'pickup' ? pickup : destination

  return (
    <div className="h-dvh-screen relative flex flex-col overflow-hidden bg-mineral-100 lg:flex-row">
      {/* ── Top Floating Header (Mobile) ── */}
      <header className="safe-top pointer-events-none fixed inset-x-0 top-0 z-30 flex items-center justify-between px-4 lg:hidden">
        <div className="pointer-events-auto rounded-full border border-[#e0e0e0] bg-white px-3 py-1.5 shadow-soft">
          <CabzyLogo tone="light" size="sm" />
        </div>
        <div className="pointer-events-auto flex items-center gap-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-full border border-[#e0e0e0] bg-white shadow-soft">
            <NotificationBell role="user" tone="light" />
          </div>
          <Link
            to="/history"
            aria-label="Ride history"
            className="flex h-10 w-10 items-center justify-center rounded-full border border-[#e0e0e0] bg-white text-ink shadow-soft transition-transform active:scale-95"
          >
            <History className="h-4 w-4" />
          </Link>
          <Link
            to="/users/logout"
            aria-label="Sign out"
            className="flex h-10 w-10 items-center justify-center rounded-full border border-[#e0e0e0] bg-white text-ink shadow-soft transition-transform active:scale-95"
          >
            <LogOut className="h-4 w-4" />
          </Link>
          <Link
            to="/account"
            aria-label="Account and settings"
            title="Account & Settings"
            className="rounded-full border-2 border-white shadow-soft transition-transform active:scale-95"
          >
            <Avatar person={user} fallback="RD" size="md" />
          </Link>
        </div>
      </header>

      {/* ── Left Docked Rider Console (Desktop) / Bottom Sheet (Mobile) ── */}
      <section
        className="order-2 relative z-20 flex w-full flex-col bg-white rounded-t-[24px] border-t border-[#e0e0e0] max-h-[68dvh] lg:order-1 lg:h-full lg:max-h-none lg:w-[428px] lg:shrink-0 lg:rounded-none lg:border-r lg:border-t-0"
      >
        {/* Desktop top bar */}
        <div className="hidden items-center justify-between border-b border-mineral-100 px-6 py-4 lg:flex">
          <CabzyLogo tone="light" size="sm" subtitle="Rider" />
          <div className="flex items-center gap-1.5">
            <NotificationBell role="user" tone="light" />
            <Link
              to="/history"
              aria-label={t.rideHistory}
              title={t.rideHistory}
              className="flex h-9 w-9 items-center justify-center rounded-full text-mineral-600 transition-colors hover:bg-mineral-100 hover:text-mineral-900"
            >
              <History className="h-[18px] w-[18px]" />
            </Link>
            <Link
              to="/users/logout"
              aria-label="Sign out"
              title="Sign out"
              className="flex h-9 w-9 items-center justify-center rounded-full text-mineral-600 transition-colors hover:bg-mineral-100 hover:text-mineral-900"
            >
              <LogOut className="h-[18px] w-[18px]" />
            </Link>
            <Link
              to="/account"
              aria-label="Open account and settings"
              title="Account & Settings"
              className="ml-1 rounded-full ring-offset-2 transition-transform hover:scale-105 focus-visible:ring-2 focus-visible:ring-primary-focus"
            >
              <Avatar person={user} fallback="RD" size="sm" />
            </Link>
          </div>
        </div>

        {/* Mobile sheet handle */}
        <div className="flex justify-center pt-2.5 lg:hidden">
          <span className="h-1 w-9 rounded-full bg-mineral-200" />
        </div>

        {/* Dynamic Panel Body */}
        <div className="safe-bottom flex-1 overflow-y-auto px-5 pb-5 pt-4 lg:px-6 lg:py-6">
          <AnimatePresence mode="wait">
            {(step === 'idle' || step === 'search') && (
              <motion.div key="route-planner" {...SHEET_MOTION}>
                <div className="mb-4 flex items-start justify-between gap-2">
                  <div>
                    <h1 className="text-[22px] font-semibold tracking-[-0.025em] text-mineral-900 sm:text-[24px]">
                      {t.whereTo}{user?.fullname?.firstname ? `, ${user.fullname.firstname}` : ''}?
                    </h1>
                    <p className="mt-0.5 text-[13.5px] text-mineral-500">
                      {t.searchSub}
                    </p>
                  </div>
                  {step === 'search' && (
                    <button
                      type="button"
                      onClick={() => {
                        setStep('idle')
                        setSuggestions([])
                      }}
                      aria-label="Collapse search"
                      className="flex h-8 w-8 items-center justify-center rounded-full bg-mineral-100 text-mineral-600 hover:bg-mineral-200"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  )}
                </div>

                <form onSubmit={handleFindTrip} className="space-y-3">
                  <div className="relative rounded-2xl border border-mineral-200 bg-mineral-50/70 p-2.5">
                    {/* Vertical connector pins */}
                    <div className="pointer-events-none absolute left-[24px] top-[30px] bottom-[30px] flex flex-col items-center">
                      <span className="h-2.5 w-2.5 rounded-full bg-primary ring-4 ring-primary/15" />
                      <span className="my-1 w-[2px] flex-1 bg-black/[0.15]" />
                      <span className="h-2.5 w-2.5 rounded-[3px] bg-ink" />
                    </div>

                    <div className="space-y-2 pl-7">
                      <div className="relative">
                        <input
                          type="text"
                          value={pickup}
                          onFocus={() => {
                            setActiveField('pickup')
                            setStep('search')
                          }}
                          onChange={handlePickupChange}
                          placeholder={t.pickupPlaceholder}
                          aria-label={t.pickupPlaceholder}
                          className="h-11 w-full rounded-xl bg-white px-3.5 pr-9 text-[14.5px] text-mineral-900 placeholder:text-mineral-400 outline-none ring-1 ring-mineral-200/80 transition-shadow focus:ring-2 focus:ring-mineral-900"
                        />
                        {pickup && (
                          <button
                            type="button"
                            onClick={() => {
                              setPickup('')
                              setPickupCoords(null)
                              setSuggestions([])
                            }}
                            aria-label="Clear pickup"
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-mineral-400 hover:text-mineral-900"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        )}
                      </div>

                      <div className="relative">
                        <input
                          type="text"
                          value={destination}
                          onFocus={() => {
                            setActiveField('destination')
                            setStep('search')
                          }}
                          onChange={handleDestinationChange}
                          placeholder={t.destinationPlaceholder}
                          aria-label={t.destinationPlaceholder}
                          className="h-11 w-full rounded-xl bg-white px-3.5 pr-9 text-[14.5px] text-mineral-900 placeholder:text-mineral-400 outline-none ring-1 ring-mineral-200/80 transition-shadow focus:ring-2 focus:ring-mineral-900"
                        />
                        {destination && (
                          <button
                            type="button"
                            onClick={() => {
                              setDestination('')
                              setDestinationCoords(null)
                              setSuggestions([])
                            }}
                            aria-label="Clear destination"
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-mineral-400 hover:text-mineral-900"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  <AppleButton
                    type="submit"
                    variant="primary"
                    size="lg"
                    loading={fareLoading}
                    loadingText="Calculating fares…"
                    disabled={pickup.trim().length < 3 || destination.trim().length < 3}
                    className="w-full"
                  >
                    {t.findRides}
                  </AppleButton>
                </form>

                {savedPlaces.length > 0 && step === 'idle' && (
                  <div className="mt-4 border-t border-mineral-100 pt-3.5">
                    <div className="mb-2 flex items-center justify-between">
                      <span className="text-[11.5px] font-semibold uppercase tracking-[0.06em] text-mineral-500">
                        {t.savedPlaces}
                      </span>
                      <Link to="/account" className="text-[12px] font-medium text-[#0066cc] hover:underline">
                        {t.manage}
                      </Link>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {savedPlaces.map((place, idx) => {
                        const PlaceIcon =
                          place.type === 'home' ? HomeIcon : place.type === 'work' ? Briefcase : MapPin
                        return (
                          <button
                            key={place._id || `${place.label}-${idx}`}
                            type="button"
                            onClick={() => handleSelectSavedPlace(place)}
                            className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-mineral-200 bg-mineral-50 px-3 py-1.5 text-[12.5px] font-medium text-mineral-800 transition-colors hover:border-[#0066cc]/50 hover:bg-white"
                            title={place.address}
                          >
                            <PlaceIcon className="h-3.5 w-3.5 shrink-0 text-[#0066cc]" />
                            <span className="truncate">{place.label}</span>
                          </button>
                        )
                      })}
                    </div>
                  </div>
                )}

                {step === 'search' && (
                  <div className="mt-4 border-t border-mineral-100 pt-3">
                    <LocationSearchPanel
                      suggestions={suggestions}
                      loading={searchLoading}
                      query={activeQuery}
                      activeField={activeField}
                      onSelectSuggestion={handleSelectSuggestion}
                      onUseCurrentLocation={handleUseCurrentLocation}
                      locatingCurrent={locatingCurrent}
                    />
                  </div>
                )}
              </motion.div>
            )}

            {step === 'vehicles' && (
              <motion.div key="vehicle-picker" {...SHEET_MOTION}>
                <VehiclePanel
                  fare={fare}
                  loadingFare={fareLoading}
                  fareError={fareError}
                  selectedVehicle={selectedVehicle}
                  onSelectVehicle={setSelectedVehicle}
                  onContinue={() => setStep('confirm')}
                  onBack={() => setStep('idle')}
                />
              </motion.div>
            )}

            {step === 'confirm' && (
              <motion.div key="confirm-trip" {...SHEET_MOTION}>
                <ConfirmRide
                  pickup={pickup}
                  destination={destination}
                  vehicleType={selectedVehicle}
                  fare={fare}
                  paymentMethod={paymentMethod}
                  savedUpiId={user?.preferences?.upiId || ''}
                  otpRequired={user?.preferences?.ridePinEnabled !== false}
                  onPaymentMethodChange={setPaymentMethod}
                  creating={creatingRide}
                  onConfirm={handleCreateRide}
                  onBack={() => setStep('vehicles')}
                />
              </motion.div>
            )}

            {step === 'looking' && (
              <motion.div key="looking-driver" {...SHEET_MOTION}>
                <LookingForDriver
                  pickup={pickup}
                  destination={destination}
                  vehicleType={selectedVehicle}
                  fare={fare}
                  ride={ride}
                  cancelling={cancellingRide}
                  onCancel={handleCancelRide}
                />
              </motion.div>
            )}

            {step === 'waiting' && (
              <motion.div key="waiting-driver" {...SHEET_MOTION}>
                <WaitingForDriver
                  ride={ride}
                  etaMinutes={captainEtaMinutes}
                  shareLiveLocation={user?.preferences?.shareLiveLocation !== false}
                  cancelling={cancellingRide}
                  onCancel={handleCancelRide}
                />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </section>

      {/* ── Live Map Canvas ── */}
      <div className="order-1 relative flex-1 min-h-[34dvh] lg:order-2 lg:h-full">
        <LiveTracking
          tone="light"
          pickupCoords={pickupCoords}
          destinationCoords={destinationCoords}
          captainCoords={captainCoords}
          onLocationResolved={setUserCoords}
        />
      </div>
    </div>
  )
}
