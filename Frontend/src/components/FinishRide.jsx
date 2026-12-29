import { useState } from 'react'
import { X } from 'lucide-react'
import { api } from '@/lib/api'
import { useToast } from '@/context/ToastContext'
import { formatCurrency, formatDistance, formatDuration, getErrorMessage, getInitials, getPersonName } from '@/lib/utils'
import RouteLine from './mobility/RouteLine'
import AppleButton from './apple/AppleButton'

export default function FinishRide({ ride, onClose, onCompleted }) {
  const [finishing, setFinishing] = useState(false)
  const toast = useToast()

  const totalFare = Number(ride?.fare) || 0
  const platformFee = Math.round(totalFare * 0.25)
  const captainEarning = Math.max(0, totalFare - platformFee)

  const handleEndRide = async () => {
    if (!ride?._id) return
    setFinishing(true)
    try {
      await api.post('/rides/end-ride', { rideId: ride._id })
      toast.success(`Trip completed. ${formatCurrency(captainEarning)} earned.`)
      onCompleted?.()
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not complete ride.'))
    } finally {
      setFinishing(false)
    }
  }

  return (
    <div className="flex h-full flex-col text-white">
      <div className="mb-5 flex items-center justify-between gap-2">
        <div>
          <p className="text-[12px] font-semibold text-primary-on-dark">Arrived</p>
          <h3 className="mt-0.5 font-display text-[22px] font-semibold tracking-[-0.02em] text-white">
            Complete ride
          </h3>
        </div>
        <button
          type="button"
          onClick={onClose}
          disabled={finishing}
          aria-label="Close finish ride panel"
          className="flex h-9 w-9 items-center justify-center rounded-full bg-[#333336] text-[#cccccc] hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="flex items-center gap-3 rounded-[16px] border border-white/[0.1] bg-[#1c1c1e] p-4">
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

      <div className="mt-3 rounded-[16px] border border-white/[0.1] bg-[#1c1c1e] p-4">
        <RouteLine pickup={ride?.pickup} destination={ride?.destination} tone="dark" compact />
      </div>

      <div className="mt-3 rounded-[16px] border border-white/[0.1] bg-[#1c1c1e] p-4 text-[13.5px] space-y-2.5">
        <div className="flex justify-between text-[#a1a1a6]">
          <span>Collect cash from rider</span>
          <span className="font-mono font-semibold text-white tabular">{formatCurrency(totalFare)}</span>
        </div>
        <div className="flex justify-between text-[#a1a1a6]">
          <span>Platform fee (25%)</span>
          <span className="font-mono tabular">−{formatCurrency(platformFee)}</span>
        </div>
        <div className="h-px bg-white/[0.1]" />
        <div className="flex justify-between text-[15px] font-semibold text-white">
          <span>Net earning (75%)</span>
          <span className="font-mono text-primary-on-dark tabular">{formatCurrency(captainEarning)}</span>
        </div>
      </div>

      <p className="mt-4 text-center text-[12px] text-[#8e8e93]">
        Confirm once the rider has exited safely and cash payment is settled.
      </p>

      <AppleButton
        variant="primary"
        size="lg"
        loading={finishing}
        loadingText="Finishing…"
        onClick={handleEndRide}
        className="mt-auto w-full"
      >
        Finish Ride
      </AppleButton>
    </div>
  )
}
