import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Printer, RotateCcw, X } from 'lucide-react'
import { api } from '@/lib/api'
import {
  formatCurrency,
  formatDateTime,
  formatDistance,
  formatDuration,
  getPersonName,
  getVehicleMeta,
} from '@/lib/utils'
import Avatar from './Avatar'
import RouteLine from './RouteLine'
import StatusBadge from './StatusBadge'
import AppleButton from '@/components/apple/AppleButton'

export default function TripReceiptModal({ ride, role = 'user', onClose, onRebook }) {
  const isDark = role === 'captain'
  const [receipt, setReceipt] = useState(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!ride?._id || ride.status !== 'completed') {
      setReceipt(null)
      return
    }
    let active = true
    setLoading(true)
    const url = role === 'captain' ? `/rides/captain/${ride._id}/receipt` : `/rides/${ride._id}/receipt`
    api
      .get(url)
      .then((res) => {
        if (active) setReceipt(res.data?.receipt || null)
      })
      .catch(() => {
        if (active) setReceipt(null)
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [ride, role])

  useEffect(() => {
    if (!ride) return undefined
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [ride, onClose])

  const counterpart = role === 'captain' ? ride?.user : ride?.captain
  const vehicle = getVehicleMeta(ride?.vehicleType || ride?.captain?.vehicle?.vehicleType)
  const netCaptainPayout = ride ? Math.round((Number(ride.fare) || 0) * 0.75) : 0

  return (
    <AnimatePresence>
      {ride && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 z-[920] bg-black/55"
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Trip details"
            initial={{ opacity: 0, y: 24, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.98 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            className="fixed inset-0 z-[950] flex items-center justify-center p-4 pointer-events-none"
          >
            <div
              className={`pointer-events-auto max-h-[88dvh] w-full max-w-[500px] overflow-y-auto rounded-[24px] border p-6 ${
                isDark
                  ? 'border-white/[0.12] bg-[#1d1d1f] text-white'
                  : 'border-[#e0e0e0] bg-white text-[#1d1d1f]'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <StatusBadge status={ride.status} tone={isDark ? 'dark' : 'light'} />
                  <h2 className="mt-2 font-display text-[22px] font-semibold tracking-[-0.02em]">
                    Trip Details
                  </h2>
                  <p className={`text-[12.5px] ${isDark ? 'text-white/50' : 'text-[#6e6e73]'}`}>
                    {formatDateTime(ride.completedAt || ride.createdAt)} · {vehicle.name}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close trip details"
                  className={`flex h-9 w-9 items-center justify-center rounded-full border transition-colors ${
                    isDark
                      ? 'border-white/15 bg-white/[0.06] text-white/75 hover:bg-white/[0.12]'
                      : 'border-[#e0e0e0] bg-[#f5f5f7] text-[#333333] hover:bg-[#e8e8ed]'
                  }`}
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {counterpart && (
                <div
                  className={`mt-5 flex items-center justify-between gap-3 rounded-2xl border p-3.5 ${
                    isDark
                      ? 'border-white/[0.08] bg-[#272729]'
                      : 'border-[#e8e8ed] bg-[#f5f5f7]'
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <Avatar
                      person={counterpart}
                      fallback={role === 'captain' ? 'RD' : 'CP'}
                      tone={isDark ? 'dark' : 'light'}
                    />
                    <div className="min-w-0">
                      <p className="truncate text-[14.5px] font-semibold capitalize">
                        {getPersonName(counterpart, role === 'captain' ? 'Cabzy Rider' : 'Cabzy Captain')}
                      </p>
                      <p className={`truncate text-[12px] ${isDark ? 'text-white/55' : 'text-[#6e6e73]'}`}>
                        {role === 'captain'
                          ? 'Rider'
                          : [
                              ride.captain?.vehicle?.color,
                              ride.captain?.vehicle?.model,
                              ride.captain?.vehicle?.plate,
                            ]
                              .filter(Boolean)
                              .join(' · ') || vehicle.name}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className={`text-[11px] uppercase tracking-[0.08em] ${isDark ? 'text-white/45' : 'text-[#6e6e73]'}`}>
                      {role === 'captain' ? 'Your payout' : 'Trip fare'}
                    </p>
                    <p className={`font-mono text-[18px] font-semibold tabular ${isDark ? 'text-primary-on-dark' : ''}`}>
                      {formatCurrency(role === 'captain' ? netCaptainPayout : ride.fare)}
                    </p>
                  </div>
                </div>
              )}

              <div
                className={`mt-4 rounded-2xl border p-4 ${
                  isDark ? 'border-white/[0.08] bg-[#272729]' : 'border-[#e8e8ed] bg-[#f5f5f7]'
                }`}
              >
                <RouteLine
                  pickup={ride.pickup}
                  destination={ride.destination}
                  tone={isDark ? 'dark' : 'light'}
                />
                <div
                  className={`mt-3 flex flex-wrap items-center justify-between gap-2 border-t pt-3 text-[12.5px] ${
                    isDark ? 'border-white/[0.08] text-white/60' : 'border-[#e0e0e0] text-[#6e6e73]'
                  }`}
                >
                  <span className="tabular">Distance: {formatDistance(ride.distance)}</span>
                  <span className="tabular">Duration: {formatDuration(ride.duration)}</span>
                  <span className="uppercase font-mono text-[11px]">
                    {receipt?.receiptId || `ID #${String(ride._id).slice(-6)}`}
                  </span>
                </div>
              </div>

              {ride.status === 'completed' && (
                <div
                  className={`mt-4 rounded-2xl border p-4 ${
                    isDark ? 'border-white/[0.08] bg-[#272729]' : 'border-[#e8e8ed] bg-white'
                  }`}
                >
                  <p className={`mb-2.5 text-[11.5px] font-semibold uppercase tracking-[0.1em] ${isDark ? 'text-white/45' : 'text-[#6e6e73]'}`}>
                    Receipt Summary
                  </p>
                  {loading ? (
                    <div className={`h-20 rounded-xl ${isDark ? 'skeleton-dark' : 'skeleton-light'}`} />
                  ) : (
                    <div className="space-y-2 text-[13.5px]">
                      {receipt?.lineItems && (
                        <>
                          <div className="flex justify-between">
                            <span className={isDark ? 'text-white/65' : 'text-[#6e6e73]'}>Ride charge</span>
                            <span className="font-mono font-medium tabular">{formatCurrency(receipt.lineItems.rideCharge)}</span>
                          </div>
                          {receipt.lineItems.bookingFee > 0 && (
                            <div className="flex justify-between">
                              <span className={isDark ? 'text-white/65' : 'text-[#6e6e73]'}>Booking fee</span>
                              <span className="font-mono font-medium tabular">{formatCurrency(receipt.lineItems.bookingFee)}</span>
                            </div>
                          )}
                          <div className="flex justify-between">
                            <span className={isDark ? 'text-white/65' : 'text-[#6e6e73]'}>Taxes (5% GST)</span>
                            <span className="font-mono font-medium tabular">{formatCurrency(receipt.lineItems.tax)}</span>
                          </div>
                        </>
                      )}
                      {role === 'captain' && (
                        <>
                          <div className="flex justify-between border-t border-white/[0.08] pt-2">
                            <span className="text-white/65">Gross fare</span>
                            <span className="font-mono font-medium tabular">
                              {formatCurrency(receipt?.captainSettlement?.grossFare ?? ride.fare)}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-white/65">Platform fee (25%)</span>
                            <span className="font-mono tabular text-white/75">
                              -{formatCurrency(receipt?.captainSettlement?.platformFee ?? Math.max(0, Math.round(ride.fare) - netCaptainPayout))}
                            </span>
                          </div>
                          <div className="flex justify-between border-t border-white/[0.08] pt-2 font-semibold">
                            <span>Net earnings (75%)</span>
                            <span className="font-mono text-primary-on-dark tabular">
                              {formatCurrency(receipt?.captainSettlement?.netEarnings ?? netCaptainPayout)}
                            </span>
                          </div>
                        </>
                      )}
                      {role === 'user' && (
                        <div className="flex justify-between border-t border-[#e8e8ed] pt-2 font-semibold">
                          <span>
                            Total paid ({receipt?.paymentMethod || (ride.paymentMethod ? ride.paymentMethod.toUpperCase() : 'Cash')})
                          </span>
                          <span className="font-mono tabular">
                            {formatCurrency(receipt?.lineItems?.totalFare ?? ride.fare)}
                          </span>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              <div className="mt-5 flex flex-wrap gap-3">
                {ride.status === 'completed' && (
                  <AppleButton
                    variant={isDark ? 'neutralDark' : 'neutralLight'}
                    onClick={() => window.print()}
                    className="flex-1 gap-2"
                  >
                    <Printer className="h-4 w-4" />
                    Print Receipt
                  </AppleButton>
                )}
                {role === 'user' && onRebook && (
                  <AppleButton
                    variant="primary"
                    onClick={() => onRebook(ride)}
                    className="flex-1 gap-2"
                  >
                    <RotateCcw className="h-4 w-4" />
                    Book Again
                  </AppleButton>
                )}
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  )
}
