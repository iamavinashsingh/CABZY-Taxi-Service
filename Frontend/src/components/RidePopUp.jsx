import { X } from 'lucide-react'
import { formatDistance, formatDuration, getInitials, getPersonName } from '@/lib/utils'
import RouteLine from './mobility/RouteLine'
import StatusBadge from './mobility/StatusBadge'
import AppleButton from './apple/AppleButton'
import FareOdometer from './apple/FareOdometer'

export default function RidePopUp({ ride, accepting = false, onAccept, onDecline }) {
  return (
    <div className="flex flex-col text-white">
      <div className="mb-4 flex items-center justify-between gap-2">
        <StatusBadge status="pending" label="Incoming request" tone="dark" />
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
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#333336] text-[14px] font-semibold text-white">
            {getInitials(ride?.user, 'RD')}
          </div>
          <div className="min-w-0">
            <h4 className="truncate text-[16px] font-semibold text-white capitalize">
              {getPersonName(ride?.user, 'Cabzy Rider')}
            </h4>
            <p className="text-[12.5px] text-[#a1a1a6] tabular">
              {formatDistance(ride?.distance)} · {formatDuration(ride?.duration)}
            </p>
          </div>
        </div>
        <div className="shrink-0 text-right">
          <p className="text-[11px] uppercase tracking-[0.06em] text-[#8e8e93]">Fare</p>
          <FareOdometer value={ride?.fare} className="text-[20px] font-semibold text-primary-on-dark" />
        </div>
      </div>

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
