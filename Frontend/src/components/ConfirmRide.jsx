import { ArrowLeft } from 'lucide-react'
import { getVehicleMeta } from '@/lib/utils'
import RouteLine from './mobility/RouteLine'
import AppleButton from './apple/AppleButton'
import FareOdometer from './apple/FareOdometer'

export default function ConfirmRide({
  pickup,
  destination,
  vehicleType,
  fare = {},
  creating = false,
  onConfirm,
  onBack,
}) {
  const vehicle = getVehicleMeta(vehicleType)
  const amount = fare?.[vehicleType]

  return (
    <div className="flex flex-col">
      <div className="mb-4 flex items-center gap-3">
        <button
          type="button"
          onClick={onBack}
          disabled={creating}
          aria-label="Back to vehicle selection"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#d2d2d7] bg-[#f5f5f7] text-ink transition-transform active:scale-95 disabled:opacity-50"
        >
          <ArrowLeft className="h-4 w-4" />
        </button>
        <div>
          <h3 className="font-display text-[20px] font-semibold tracking-[-0.02em] text-ink">
            Confirm your trip
          </h3>
          <p className="text-[12.5px] text-[#6e6e73]">Review route and upfront fare</p>
        </div>
      </div>

      <div className="flex items-center gap-4 rounded-[16px] border border-[#e0e0e0] bg-[#f5f5f7] p-3.5">
        <div className="flex h-20 w-28 shrink-0 items-center justify-center overflow-hidden rounded-[12px] bg-white">
          <img
            src={vehicle.image}
            alt={vehicle.name}
            className="h-full w-full scale-105 object-contain mix-blend-multiply"
          />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-primary">
            {vehicle.baseNote}
          </p>
          <h4 className="mt-0.5 text-[17.5px] font-semibold text-ink">{vehicle.name}</h4>
          <p className="text-[12.5px] text-[#6e6e73]">Est. arrival {vehicle.etaRange}</p>
        </div>
      </div>

      <div className="mt-3.5 rounded-[16px] border border-[#e0e0e0] bg-white p-4">
        <RouteLine pickup={pickup} destination={destination} animated />
      </div>

      <div className="mt-3.5 flex items-center justify-between rounded-[16px] bg-[#f5f5f7] px-4 py-3.5">
        <div>
          <p className="text-[14px] font-semibold text-ink">Cash on arrival</p>
          <p className="text-[12px] text-[#6e6e73]">Estimated total fare</p>
        </div>
        <FareOdometer value={amount} className="text-[22px] font-semibold text-ink" />
      </div>

      <p className="mt-3 px-1 text-[12px] text-[#6e6e73]">
        A unique 6-digit OTP is generated once a captain accepts.
      </p>

      <AppleButton
        variant="primary"
        size="lg"
        loading={creating}
        loadingText="Dispatching…"
        onClick={onConfirm}
        className="mt-4 w-full"
      >
        Confirm {vehicle.shortName}
      </AppleButton>
    </div>
  )
}
