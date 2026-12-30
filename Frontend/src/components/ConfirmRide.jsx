import { ArrowLeft, Banknote, CreditCard, Smartphone, Wallet } from 'lucide-react'
import { formatCurrency, getVehicleMeta } from '@/lib/utils'
import { getPaymentLabel } from '@/lib/navigation'
import RouteLine from './mobility/RouteLine'
import AppleButton from './apple/AppleButton'
import FareOdometer from './apple/FareOdometer'

const PAYMENT_OPTIONS = [
  { key: 'cash', label: 'Cash', icon: Banknote },
  { key: 'upi', label: 'UPI', icon: Smartphone },
  { key: 'card', label: 'Card', icon: CreditCard },
  { key: 'wallet', label: 'Wallet', icon: Wallet },
]

export default function ConfirmRide({
  pickup,
  destination,
  vehicleType,
  fare = {},
  paymentMethod = 'cash',
  savedUpiId = '',
  otpRequired = true,
  onPaymentMethodChange,
  creating = false,
  onConfirm,
  onBack,
}) {
  const vehicle = getVehicleMeta(vehicleType)
  const amount = fare?.[vehicleType]
  const details = fare?.breakdown?.[vehicleType]
  const surgeMultiplier = Number(details?.surgeMultiplier) || 1
  const tripCharge = details
    ? (Number(details.baseFare) || 0) + (Number(details.distanceCharge) || 0) + (Number(details.timeCharge) || 0)
    : 0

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
          <p className="text-[12.5px] text-[#6e6e73]">Review route and fare breakdown</p>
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

      <div className="mt-3.5 rounded-[16px] bg-[#f5f5f7] px-4 py-3.5">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-[14px] font-semibold text-ink">{getPaymentLabel(paymentMethod)} on arrival</p>
            <p className="text-[12px] text-[#6e6e73]">
              {surgeMultiplier > 1
                ? `Dynamic fare (${surgeMultiplier.toFixed(2).replace(/\.?0+$/, '')}×)`
                : 'Estimated total fare'}
            </p>
          </div>
          <FareOdometer value={amount} className="text-[22px] font-semibold text-ink" />
        </div>

        {onPaymentMethodChange && (
          <div className="mt-3 grid grid-cols-4 gap-1.5 border-t border-[#e0e0e0] pt-3">
            {PAYMENT_OPTIONS.map((opt) => {
              const Icon = opt.icon
              const active = paymentMethod === opt.key
              return (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => onPaymentMethodChange(opt.key)}
                  className={`flex flex-col items-center gap-1 rounded-xl border py-2 text-[11px] font-semibold transition-colors ${
                    active
                      ? 'border-[#0066cc] bg-white text-[#0066cc]'
                      : 'border-transparent bg-white/60 text-[#6e6e73] hover:bg-white'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {opt.label}
                </button>
              )
            })}
          </div>
        )}

        {paymentMethod === 'upi' && savedUpiId && (
          <p className="mt-2 text-[11.5px] text-[#0066cc]">Saved UPI: {savedUpiId}</p>
        )}

        {details && (
          <div className="mt-3 space-y-1.5 border-t border-[#e0e0e0] pt-3 text-[12px] text-[#6e6e73]">
            <div className="flex justify-between">
              <span>Base, distance &amp; time</span>
              <span className="font-mono tabular text-ink">{formatCurrency(tripCharge)}</span>
            </div>
            {details.surgeCharge > 0 && (
              <div className="flex justify-between gap-3">
                <span className="min-w-0">
                  Dynamic adjustment ({surgeMultiplier.toFixed(2).replace(/\.?0+$/, '')}×)
                  {Array.isArray(details.factors) && details.factors.length > 0 && (
                    <span className="block text-[11px] text-[#86868b]">
                      {details.factors.map((f) => f.label).join(' · ')}
                    </span>
                  )}
                </span>
                <span className="shrink-0 font-mono tabular text-[#6b4d00]">
                  +{formatCurrency(details.surgeCharge)}
                </span>
              </div>
            )}
            <div className="flex justify-between">
              <span>Booking fee &amp; GST ({Math.round((details.taxRate || 0.05) * 100)}%)</span>
              <span className="font-mono tabular text-ink">
                {formatCurrency((Number(details.bookingFee) || 0) + (Number(details.tax) || 0))}
              </span>
            </div>
          </div>
        )}
      </div>

      <p className="mt-3 px-1 text-[12px] text-[#6e6e73]">
        {otpRequired
          ? 'A unique 6-digit OTP is generated once a captain accepts.'
          : 'Ride PIN verification is turned off in your Safety settings.'}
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
