import { Check, Copy } from 'lucide-react'
import { useState } from 'react'
import { formatOtp, getInitials, getPersonName, getVehicleMeta } from '@/lib/utils'
import RouteLine from './mobility/RouteLine'
import StatusBadge from './mobility/StatusBadge'
import FareOdometer from './apple/FareOdometer'
import AppleButton from './apple/AppleButton'

export default function WaitingForDriver({ ride, cancelling = false, onCancel }) {
  const [copied, setCopied] = useState(false)
  const captain = ride?.captain
  const vehicle = getVehicleMeta(ride?.vehicleType || captain?.vehicle?.vehicleType)
  const vehicleLabel =
    [captain?.vehicle?.color, captain?.vehicle?.model].filter(Boolean).join(' ') || vehicle.name

  const handleCopyOtp = async () => {
    if (!ride?.otp) return
    try {
      await navigator.clipboard.writeText(String(ride.otp))
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    } catch {
      // clipboard unavailable
    }
  }

  return (
    <div className="flex flex-col">
      <div className="mb-4 flex items-center justify-between gap-2">
        <div>
          <StatusBadge status="accepted" label="Captain on the way" />
          <h3 className="mt-2 font-display text-[21px] font-semibold tracking-[-0.02em] text-ink">
            Meet your captain
          </h3>
        </div>
        <div className="flex h-14 w-20 shrink-0 items-center justify-center overflow-hidden rounded-[12px] bg-[#f5f5f7] border border-[#e0e0e0]">
          <img
            src={vehicle.image}
            alt={vehicle.name}
            className="h-full w-full scale-110 object-contain mix-blend-multiply"
          />
        </div>
      </div>

      <div className="flex items-center justify-between gap-3 rounded-[16px] border border-[#e0e0e0] bg-white p-3.5">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-ink text-[14px] font-semibold text-white">
            {getInitials(captain, 'CP')}
          </div>
          <div className="min-w-0">
            <h4 className="truncate text-[15.5px] font-semibold text-ink capitalize">
              {getPersonName(captain, 'Your Captain')}
            </h4>
            <p className="truncate text-[12.5px] text-[#6e6e73] capitalize">{vehicleLabel}</p>
          </div>
        </div>
        <div className="shrink-0 rounded-[8px] border border-[#e0e0e0] bg-[#f5f5f7] px-2.5 py-1.5">
          <span className="block font-mono text-[13px] font-bold uppercase tracking-[0.06em] text-ink">
            {captain?.vehicle?.plate || 'PENDING'}
          </span>
        </div>
      </div>

      <div className="mt-3 flex items-center justify-between rounded-[16px] bg-ink px-4 py-3.5 text-white">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-primary-on-dark">
            Pickup OTP
          </p>
          <p className="mt-0.5 text-[12px] text-[#cccccc]">Share after boarding</p>
        </div>
        <button
          type="button"
          onClick={handleCopyOtp}
          aria-label="Copy pickup OTP"
          className="inline-flex items-center gap-2 rounded-[10px] border border-white/15 bg-[#272729] px-3.5 py-2 font-mono text-[20px] font-semibold tracking-[0.14em] text-white tabular transition-colors hover:bg-[#333336]"
        >
          <span>{formatOtp(ride?.otp)}</span>
          {copied ? (
            <Check className="h-4 w-4 text-[#34c759]" />
          ) : (
            <Copy className="h-3.5 w-3.5 text-[#a1a1a6]" />
          )}
        </button>
      </div>

      <div className="mt-3 rounded-[16px] border border-[#e0e0e0] bg-[#f5f5f7] p-4">
        <RouteLine pickup={ride?.pickup} destination={ride?.destination} compact />
        <div className="mt-3 flex items-center justify-between border-t border-[#e0e0e0] pt-3">
          <span className="text-[12.5px] font-medium text-[#6e6e73]">Cash payable</span>
          <FareOdometer value={ride?.fare} className="text-[17px] font-semibold text-ink" />
        </div>
      </div>

      {onCancel && (
        <AppleButton
          variant="danger"
          loading={cancelling}
          loadingText="Cancelling…"
          onClick={onCancel}
          className="mt-4 w-full"
        >
          Cancel Ride
        </AppleButton>
      )}
    </div>
  )
}
