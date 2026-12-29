import { ArrowLeft } from 'lucide-react'
import { cn, VEHICLE_CATALOG } from '@/lib/utils'
import AppleButton from './apple/AppleButton'
import FareOdometer from './apple/FareOdometer'

export default function VehiclePanel({
  fare = {},
  loadingFare = false,
  selectedVehicle,
  onSelectVehicle,
  onContinue,
  onBack,
  fareError = '',
}) {
  return (
    <div className="flex flex-col">
      <div className="mb-4 flex items-center gap-3">
        <button
          type="button"
          onClick={onBack}
          aria-label="Back to route search"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#d2d2d7] bg-[#f5f5f7] text-ink transition-transform active:scale-95"
        >
          <ArrowLeft className="h-4 w-4" />
        </button>
        <div>
          <h3 className="font-display text-[20px] font-semibold tracking-[-0.02em] text-ink">
            Choose a ride
          </h3>
          <p className="text-[12.5px] text-[#6e6e73]">Upfront fares based on distance</p>
        </div>
      </div>

      {fareError && (
        <div className="mb-3 rounded-[12px] border border-[#ff3b30]/25 bg-[#ff3b30]/8 px-3.5 py-2.5 text-[13px] text-[#d70015]">
          {fareError}
        </div>
      )}

      <div className="space-y-2.5">
        {VEHICLE_CATALOG.map((vehicle) => {
          const isSelected = selectedVehicle === vehicle.key
          const price = fare?.[vehicle.key]
          const seatText = vehicle.key === 'car' ? '4–6 seats' : vehicle.key === 'auto' ? '3 seats' : '1 seat'

          return (
            <button
              key={vehicle.key}
              type="button"
              onClick={() => onSelectVehicle(vehicle.key)}
              className={cn(
                'flex w-full items-center gap-3.5 rounded-[16px] border p-3 text-left transition-colors duration-150',
                isSelected
                  ? 'border-primary bg-primary/[0.04] ring-1 ring-primary'
                  : 'border-[#e0e0e0] bg-white hover:border-[#b0b0b5]'
              )}
            >
              <div className="flex h-16 w-[84px] shrink-0 items-center justify-center overflow-hidden rounded-[12px] bg-[#f5f5f7]">
                <img
                  src={vehicle.image}
                  alt={vehicle.name}
                  className="h-full w-full scale-105 object-contain mix-blend-multiply"
                />
              </div>

              <div className="min-w-0 flex-1">
                <p className="text-[15.5px] font-semibold text-ink">{vehicle.name}</p>
                <p className="mt-0.5 truncate text-[12.5px] text-[#6e6e73]">
                  {seatText} · {vehicle.etaRange}
                </p>
              </div>

              <div className="shrink-0 text-right">
                {loadingFare ? (
                  <div className="ml-auto h-5 w-14 rounded skeleton-light" />
                ) : (
                  <FareOdometer value={price} className="text-[17px] font-semibold text-ink" />
                )}
              </div>
            </button>
          )
        })}
      </div>

      <AppleButton
        variant="primary"
        size="lg"
        disabled={!selectedVehicle || loadingFare || !Number.isFinite(Number(fare?.[selectedVehicle]))}
        onClick={onContinue}
        className="mt-5 w-full"
      >
        {selectedVehicle
          ? `Continue with ${VEHICLE_CATALOG.find((v) => v.key === selectedVehicle)?.name}`
          : 'Choose a vehicle'}
      </AppleButton>
    </div>
  )
}
