import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ShieldAlert, ShieldCheck } from 'lucide-react'
import { api } from '@/lib/api'
import {
  formatDistance,
  formatDuration,
  getVehicleMeta,
} from '@/lib/utils'
import { CabzyLogo } from '@/components/mobility/CabzyBrand'
import Avatar from '@/components/mobility/Avatar'
import LiveTracking from '@/components/LiveTracking'
import RouteLine from '@/components/mobility/RouteLine'
import StatusBadge from '@/components/mobility/StatusBadge'
import CabzyLoadingScreen from '@/components/mobility/CabzyLoadingScreen'

export default function TrackRide() {
  const { token } = useParams()
  const [ride, setRide] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    const fetchRide = () => {
      api
        .get(`/rides/track/${token}`)
        .then((res) => {
          if (!active) return
          setRide(res.data?.ride || null)
          setError('')
        })
        .catch(() => {
          if (!active) return
          setError('This live tracking link is invalid or has expired.')
        })
        .finally(() => {
          if (active) setLoading(false)
        })
    }

    fetchRide()
    const timer = window.setInterval(fetchRide, 12000)
    return () => {
      active = false
      window.clearInterval(timer)
    }
  }, [token])

  if (loading) {
    return <CabzyLoadingScreen message="Loading shared live trip" tone="light" />
  }

  if (error || !ride) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#f5f5f7] px-6 text-center text-[#1d1d1f]">
        <CabzyLogo tone="light" size="md" />
        <h1 className="mt-6 text-[24px] font-semibold">Tracking unavailable</h1>
        <p className="mt-2 max-w-[360px] text-[14px] text-[#6e6e73]">{error}</p>
        <Link to="/" className="apple-btn-primary mt-6">
          Go to Cabzy
        </Link>
      </div>
    )
  }

  const vehicle = getVehicleMeta(ride.vehicleType || ride.captain?.vehicle?.vehicleType)

  return (
    <div className="h-dvh-screen relative flex flex-col overflow-hidden bg-mineral-100 lg:flex-row">
      <section className="order-2 flex w-full flex-col rounded-t-[24px] border-t border-[#e0e0e0] bg-white lg:order-1 lg:h-full lg:w-[400px] lg:shrink-0 lg:rounded-none lg:border-r lg:border-t-0">
        <div className="flex items-center justify-between border-b border-mineral-100 px-6 py-4">
          <CabzyLogo tone="light" size="sm" subtitle="Shared Trip" />
          <StatusBadge status={ride.status} tone="light" />
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-5 space-y-4">
          {ride.sosTriggered && (
            <div className="flex items-start gap-2.5 rounded-2xl border border-[#ff3b30]/40 bg-[#ff3b30]/10 p-3.5 text-[13px] text-[#d70015]">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
              <div>
                <p className="font-semibold">SOS Alert Active</p>
                <p className="text-[12px]">The rider triggered an emergency alert during this trip.</p>
              </div>
            </div>
          )}

          {ride.captain && (
            <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#e0e0e0] bg-[#f5f5f7] p-3.5">
              <div className="flex min-w-0 items-center gap-3">
                <Avatar person={ride.captain} fallback="CP" />
                <div className="min-w-0">
                  <p className="truncate text-[14.5px] font-semibold capitalize">
                    {ride.captain.fullname?.firstname || 'Cabzy Captain'}
                  </p>
                  <p className="truncate text-[12px] text-[#6e6e73]">
                    {ride.captain.vehicle?.color} {ride.captain.vehicle?.model || vehicle.name}
                  </p>
                </div>
              </div>
              <span className="rounded-lg border border-[#d2d2d7] bg-white px-2.5 py-1 font-mono text-[12.5px] font-bold uppercase">
                {ride.captain.vehicle?.plate || '—'}
              </span>
            </div>
          )}

          <div className="rounded-2xl border border-[#e0e0e0] bg-white p-4">
            <RouteLine pickup={ride.pickup} destination={ride.destination} animated />
            <div className="mt-3 flex justify-between border-t border-[#e8e8ed] pt-3 text-[12.5px] text-[#6e6e73] tabular">
              <span>{formatDistance(ride.distance)}</span>
              <span>{formatDuration(ride.duration)}</span>
            </div>
          </div>

          <div className="flex items-center justify-center gap-1.5 text-[12px] text-[#6e6e73]">
            <ShieldCheck className="h-3.5 w-3.5 text-[#0066cc]" />
            <span>Read-only live link · Updates every 12 seconds</span>
          </div>
        </div>
      </section>

      <div className="order-1 relative flex-1 min-h-[42dvh] lg:order-2 lg:h-full">
        <LiveTracking
          tone="light"
          pickupCoords={ride.pickupCoords}
          destinationCoords={ride.destinationCoords}
          captainCoords={ride.captain?.location || null}
        />
      </div>
    </div>
  )
}
