import { Home as HomeIcon, X } from 'lucide-react'
import { formatDistance, formatDuration, getPersonName } from '@/lib/utils'
import { getRiderPreferenceChips } from '@/lib/alerts'
import { getPaymentLabel } from '@/lib/navigation'
import Avatar from './mobility/Avatar'
import RouteLine from './mobility/RouteLine'
import StatusBadge from './mobility/StatusBadge'
import AppleButton from './apple/AppleButton'
import FareOdometer from './apple/FareOdometer'

export default function RidePopUp({
  ride,
  homeDestination = '',
  accepting = false,
  onAccept,
  onDecline,
}) {
  const prefChips = getRiderPreferenceChips(ride?.riderPreferences)
  const paymentLabel = getPaymentLabel(ride?.paymentMethod)
  const isTowardsHome = Boolean(
    homeDestination.trim() &&
    ride?.destination &&
    ride.destination.toLowerCase().includes(homeDestination.trim().toLowerCase().split(',')[0])
  )

  return (
    <div className="flex flex-col text-white">
      <div className="mb-4 flex items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge status="pending" label="Incoming request" tone="dark" />
          <span className="rounded-full bg-white/[0.1] px-2.5 py-0.5 text-[11px] font-semibold text-white/85">
            {paymentLabel}
          </span>
          {isTowardsHome && (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#34c759]/20 px-2.5 py-0.5 text-[11px] font-semibold text-[#5ee07f]">
              <HomeIcon className="h-3 w-3" />
              Towards Home
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={onDecline}
          disabled={accepting}
          aria-label="Decline ride request"
          className="flex h-8 w-8 items-center justify-center rounded-full bg-[#333336] text-[#cccccc] hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="flex items-center justify-between gap-3 rounded-[16px] border border-white/[0.1] bg-[#1c1c1e] p-4">
        <div className="flex min-w-0 items-center gap-3">
          <Avatar person={ride?.user} fallback="RD" size="lg" tone="dark" className="h-11 w-11" />
          <div className="min-w-0">
            <h4 className="truncate text-[16px] font-semibold text-white capitalize">
              {getPersonName(ride?.user, 'Cabzy Rider')}
            </h4>
            <p className="text-[12.5px] text-[#a1a1a6] tabular">
              {formatDistance(ride?.distance)} · {formatDuration(ride?.duration)}
              {typeof ride?.distanceToPickupKm === 'number' ? ` · ${ride.distanceToPickupKm} km away` : ''}
            </p>
          </div>
        </div>
        <div className="shrink-0 text-right">
          <p className="text-[11px] uppercase tracking-[0.06em] text-[#8e8e93]">Fare</p>
          <FareOdometer value={ride?.fare} className="text-[20px] font-semibold text-primary-on-dark" />
        </div>
      </div>

      {prefChips.length > 0 && (
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {prefChips.map((chip) => (
            <span
              key={chip}
              className="rounded-full bg-primary-on-dark/15 px-2.5 py-1 text-[11px] font-semibold text-primary-on-dark"
            >
              {chip}
            </span>
          ))}
        </div>
      )}

      <div className="mt-3 rounded-[16px] border border-white/[0.1] bg-[#1c1c1e] p-4">
        <RouteLine pickup={ride?.pickup} destination={ride?.destination} tone="dark" animated compact />
      </div>

      <div className="mt-5 grid grid-cols-2 gap-3">
        <AppleButton variant="neutralDark" disabled={accepting} onClick={onDecline}>
          Decline
        </AppleButton>
        <AppleButton
          variant="primary"
          loading={accepting}
          loadingText="Accepting…"
          onClick={onAccept}
        >
          Accept Ride
        </AppleButton>
      </div>
    </div>
  )
}
