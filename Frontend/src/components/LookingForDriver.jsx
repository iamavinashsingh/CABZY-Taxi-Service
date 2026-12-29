import { formatCurrency, getVehicleMeta } from '@/lib/utils'
import VehicleRadarLoader from './mobility/VehicleRadarLoader'
import RouteLine from './mobility/RouteLine'
import AppleButton from './apple/AppleButton'

export default function LookingForDriver({
  pickup,
  destination,
  vehicleType,
  fare = {},
  ride,
  cancelling = false,
  onCancel,
}) {
  const vehicle = getVehicleMeta(vehicleType || ride?.vehicleType)
  const displayFare = ride?.fare ?? fare?.[vehicleType]

  return (
    <div className="flex flex-col">
      <div className="text-center">
        <h3 className="font-display text-[20px] font-semibold tracking-[-0.02em] text-ink">
          Finding your {vehicle.name}
        </h3>
        <p className="mt-0.5 text-[13px] text-[#6e6e73]">
          Sending your request to nearby captains
        </p>
      </div>

      <VehicleRadarLoader vehicleType={vehicle.key} />

      <div className="mt-1 rounded-[16px] border border-[#e0e0e0] bg-[#f5f5f7] p-4">
        <RouteLine
          pickup={ride?.pickup || pickup}
          destination={ride?.destination || destination}
          compact
        />
        <div className="mt-3 flex items-center justify-between border-t border-[#e0e0e0] pt-3">
          <span className="text-[12.5px] font-medium text-[#6e6e73]">Estimated fare</span>
          <span className="font-mono text-[16px] font-semibold text-ink tabular">
            {formatCurrency(displayFare)}
          </span>
        </div>
      </div>

      <AppleButton
        variant="danger"
        loading={cancelling}
        loadingText="Cancelling…"
        onClick={onCancel}
        className="mt-4 w-full"
      >
        Cancel Request
      </AppleButton>
    </div>
  )
}
