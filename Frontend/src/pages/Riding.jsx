import { useContext, useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Banknote, Home as HomeIcon, ShieldCheck } from 'lucide-react'
import { api } from '@/lib/api'
import { SocketContext } from '@/context/SocketContext'
import { UserDataContext } from '@/context/UserContext'
import { useToast } from '@/context/ToastContext'
import {
  formatCurrency,
  formatDistance,
  formatDuration,
  getInitials,
  getPersonName,
  getVehicleMeta,
} from '@/lib/utils'
import LiveTracking from '@/components/LiveTracking'
import RouteLine from '@/components/mobility/RouteLine'
import StatusBadge from '@/components/mobility/StatusBadge'
import CabzyLoadingScreen from '@/components/mobility/CabzyLoadingScreen'
import { CabzyLogo } from '@/components/mobility/CabzyBrand'

export default function Riding() {
  const location = useLocation()
  const navigate = useNavigate()
  const { socket, emitJoin } = useContext(SocketContext)
  const { user } = useContext(UserDataContext)
  const toast = useToast()

  const [ride, setRide] = useState(location.state?.ride || null)
  const [loading, setLoading] = useState(!location.state?.ride)
  const [captainCoords, setCaptainCoords] = useState(
    location.state?.ride?.captain?.location || null
  )

  useEffect(() => {
    if (user?._id) {
      emitJoin('user', user._id)
    }
  }, [user?._id, emitJoin])

  useEffect(() => {
    if (ride) return
    let active = true
    api
      .get('/rides/active')
      .then((res) => {
        if (!active) return
        if (res.data?.ride) {
          setRide(res.data.ride)
          if (res.data.ride.captain?.location?.lat != null) {
            setCaptainCoords(res.data.ride.captain.location)
          }
        } else {
          navigate('/home', { replace: true })
        }
      })
      .catch(() => {
        if (active) navigate('/home', { replace: true })
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [ride, navigate])

  useEffect(() => {
    const onRideEnded = () => {
      toast.success('Trip completed! Thank you for riding with Cabzy.')
      navigate('/home', { replace: true })
    }

    const onCaptainLocation = (payload) => {
      if (payload?.location?.lat != null && payload?.location?.lng != null) {
        setCaptainCoords(payload.location)
      }
    }

    socket.on('ride-ended', onRideEnded)
    socket.on('captain-location-updated', onCaptainLocation)

    return () => {
      socket.off('ride-ended', onRideEnded)
      socket.off('captain-location-updated', onCaptainLocation)
    }
  }, [socket, navigate, toast])

  if (loading || !ride) {
    return <CabzyLoadingScreen message="Syncing your active trip" tone="light" />
  }

  const captain = ride?.captain
  const vehicle = getVehicleMeta(ride?.vehicleType || captain?.vehicle?.vehicleType)
  const vehicleDesc = [captain?.vehicle?.color, captain?.vehicle?.model]
    .filter(Boolean)
    .join(' ') || vehicle.name

  return (
    <div className="h-dvh-screen relative flex flex-col overflow-hidden bg-mineral-100 lg:flex-row">
      {/* Floating home button */}
      <Link
        to="/home"
        aria-label="Back to home"
        className="safe-top fixed right-4 top-4 z-30 flex h-11 w-11 items-center justify-center rounded-full border border-[#e0e0e0] bg-white text-ink shadow-soft transition-transform active:scale-95 lg:hidden"
      >
        <HomeIcon className="h-4 w-4" />
      </Link>

      {/* Live Trip Panel */}
      <section className="order-2 flex w-full flex-col rounded-t-[24px] border-t border-[#e0e0e0] bg-white lg:order-1 lg:h-full lg:w-[420px] lg:shrink-0 lg:rounded-none lg:border-r lg:border-t-0">
        <div className="hidden items-center justify-between border-b border-mineral-100 px-6 py-4 lg:flex">
          <CabzyLogo tone="light" size="sm" subtitle="Live Trip" />
          <Link
            to="/home"
            className="inline-flex h-9 items-center gap-1.5 rounded-full bg-mineral-100 px-3.5 text-[13px] font-medium text-mineral-700 hover:bg-mineral-200"
          >
            <HomeIcon className="h-3.5 w-3.5" />
            Home
          </Link>
        </div>

        <div className="flex justify-center pt-2.5 lg:hidden">
          <span className="h-1 w-9 rounded-full bg-mineral-200" />
        </div>

        <div className="safe-bottom flex flex-1 flex-col overflow-y-auto px-5 pb-6 pt-4 lg:px-6 lg:py-6">
          <div className="flex items-center justify-between">
            <StatusBadge status="ongoing" label="On the way" />
            <span className="font-mono text-[12.5px] font-medium text-mineral-500 tabular">
              {formatDistance(ride?.distance)} · {formatDuration(ride?.duration)}
            </span>
          </div>

          {/* Captain card */}
          <div className="mt-4 flex items-center justify-between gap-3 rounded-2xl border border-mineral-200/80 bg-white p-4">
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-obsidian-950 text-[14px] font-semibold text-white">
                {getInitials(captain, 'CP')}
              </div>
              <div className="min-w-0">
                <h2 className="truncate text-[16px] font-semibold text-mineral-900 capitalize">
                  {getPersonName(captain, 'Your Captain')}
                </h2>
                <p className="truncate text-[13px] text-mineral-500 capitalize">{vehicleDesc}</p>
              </div>
            </div>
            <div className="flex h-12 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-mineral-50">
              <img
                src={vehicle.image}
                alt={vehicle.name}
                className="h-full w-full scale-110 object-contain mix-blend-multiply"
              />
            </div>
          </div>

          <div className="mt-2 flex items-center justify-between rounded-xl bg-mineral-50 px-3.5 py-2 text-[12.5px]">
            <span className="text-mineral-500">Vehicle plate</span>
            <span className="font-mono font-bold uppercase tracking-[0.08em] text-mineral-900">
              {captain?.vehicle?.plate || '—'}
            </span>
          </div>

          {/* Route */}
          <div className="mt-4 rounded-2xl border border-mineral-200/80 bg-mineral-50/70 p-4">
            <RouteLine pickup={ride?.pickup} destination={ride?.destination} animated />
          </div>

          {/* Fare Settlement Note (honest — cash payment, no fake checkout) */}
          <div className="mt-auto pt-5">
            <div className="flex items-center justify-between rounded-[16px] bg-ink px-4 py-4 text-white">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 text-primary-on-dark">
                  <Banknote className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-[13.5px] font-semibold">Cash settlement</p>
                  <p className="text-[12px] text-white/55">Pay captain upon drop-off</p>
                </div>
              </div>
              <span className="font-mono text-[22px] font-semibold text-primary-on-dark tabular">
                {formatCurrency(ride?.fare)}
              </span>
            </div>

            <div className="mt-3 flex items-center justify-center gap-1.5 text-[12px] text-mineral-500">
              <ShieldCheck className="h-3.5 w-3.5 text-primary" />
              <span>Verified trip · ID {String(ride?._id || '').slice(-6).toUpperCase()}</span>
            </div>
          </div>
        </div>
      </section>

      {/* Live Map */}
      <div className="order-1 relative flex-1 min-h-[42dvh] lg:order-2 lg:h-full">
        <LiveTracking
          tone="light"
          pickupCoords={ride?.pickupCoords}
          destinationCoords={ride?.destinationCoords}
          captainCoords={captainCoords}
        />
      </div>
    </div>
  )
}
