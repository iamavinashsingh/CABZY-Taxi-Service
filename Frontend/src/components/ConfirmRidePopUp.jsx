import { useState } from 'react'
import { AlertCircle, ExternalLink, X } from 'lucide-react'
import { api } from '@/lib/api'
import { useToast } from '@/context/ToastContext'
import { formatCurrency, formatDistance, getErrorMessage, getPersonName } from '@/lib/utils'
import { getRiderPreferenceChips } from '@/lib/alerts'
import { getNavigationUrl, getPaymentLabel } from '@/lib/navigation'
import Avatar from './mobility/Avatar'
import RouteLine from './mobility/RouteLine'
import OtpInput from './mobility/OtpInput'
import AppleButton from './apple/AppleButton'

export default function ConfirmRidePopUp({ ride, navigationApp = 'in-app', onStarted, onCancel }) {
  const [otp, setOtp] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [verified, setVerified] = useState(false)
  const [error, setError] = useState('')
  const toast = useToast()

  const totalFare = Number(ride?.fare) || 0
  const platformFee = Math.round(totalFare * 0.25)
  const captainEarning = Math.max(0, totalFare - platformFee)
  const otpRequired = ride?.otpRequired !== false
  const prefChips = getRiderPreferenceChips(ride?.riderPreferences)
  const pickupNavUrl = navigationApp !== 'in-app'
    ? getNavigationUrl(navigationApp, ride?.pickupCoords, ride?.pickup)
    : null

  const submitHandler = async (e) => {
    e.preventDefault()
    if (!ride?._id) return
    const cleanOtp = otp.replace(/\D/g, '')
    if (otpRequired && cleanOtp.length !== 6) {
      setError('Enter the complete 6-digit OTP from your rider.')
      return
    }
    setError('')
    setSubmitting(true)
    try {
      const response = await api.post('/rides/start-ride', {
        rideId: ride._id,
        ...(otpRequired ? { otp: cleanOtp } : {}),
      })
      setVerified(true)
      toast.success(otpRequired ? 'OTP verified. Trip started.' : 'Trip started.')
      window.setTimeout(() => onStarted?.(response.data || ride), 400)
    } catch (err) {
      setError(getErrorMessage(err, 'Incorrect OTP. Please double-check with the rider.'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="flex h-full flex-col text-white">
      <div className="mb-5 flex items-center justify-between gap-2">
        <div>
          <p className="text-[12px] font-semibold text-primary-on-dark">
            {otpRequired ? 'Pickup Verification' : 'Direct Pickup Ready'}
          </p>
          <h3 className="mt-0.5 font-display text-[22px] font-semibold tracking-[-0.02em] text-white">
            {otpRequired ? 'Verify OTP & start' : 'Confirm pickup & start'}
          </h3>
        </div>
        <button
          type="button"
          onClick={onCancel}
          disabled={submitting}
          aria-label="Cancel ride confirmation"
          className="flex h-9 w-9 items-center justify-center rounded-full bg-[#333336] text-[#cccccc] hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="flex items-center justify-between rounded-[16px] border border-white/[0.1] bg-[#1c1c1e] p-4">
        <div className="flex min-w-0 items-center gap-3">
          <Avatar person={ride?.user} fallback="RD" size="lg" tone="dark" className="h-11 w-11" />
          <div className="min-w-0">
            <h4 className="truncate text-[16px] font-semibold text-white capitalize">
              {getPersonName(ride?.user, 'Cabzy Rider')}
            </h4>
            <p className="text-[12.5px] text-[#a1a1a6] tabular">
              {formatDistance(ride?.distance)} · {getPaymentLabel(ride?.paymentMethod)}
            </p>
          </div>
        </div>
        <span className="font-mono text-[18px] font-semibold text-white tabular">
          {formatCurrency(totalFare)}
        </span>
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
        <RouteLine pickup={ride?.pickup} destination={ride?.destination} tone="dark" compact />
        {pickupNavUrl && (
          <a
            href={pickupNavUrl}
            target="_blank"
            rel="noreferrer"
            className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-white/[0.08] px-3 py-1.5 text-[12px] font-medium text-primary-on-dark hover:bg-white/[0.12]"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            Navigate to Pickup
          </a>
        )}
      </div>

      <div className="mt-3 rounded-[16px] border border-white/[0.1] bg-[#1c1c1e] p-4 text-[13.5px] space-y-2">
        <div className="flex justify-between text-[#a1a1a6]">
          <span>Rider fare</span>
          <span className="font-mono tabular">{formatCurrency(totalFare)}</span>
        </div>
        <div className="flex justify-between text-[#a1a1a6]">
          <span>Platform fee (25%)</span>
          <span className="font-mono tabular">−{formatCurrency(platformFee)}</span>
        </div>
        <div className="h-px bg-white/[0.1]" />
        <div className="flex justify-between font-semibold text-white">
          <span>Your earning (75%)</span>
          <span className="font-mono text-primary-on-dark tabular">{formatCurrency(captainEarning)}</span>
        </div>
      </div>

      <form onSubmit={submitHandler} className="mt-auto pt-6">
        {otpRequired ? (
          <>
            <p className="mb-3 text-center text-[12px] font-semibold uppercase tracking-[0.08em] text-[#a1a1a6]">
              Enter 6-digit rider OTP
            </p>
            <OtpInput
              value={otp}
              onChange={(next) => {
                setOtp(next)
                if (error) setError('')
              }}
              error={Boolean(error)}
              success={verified}
              disabled={submitting}
              tone="dark"
            />
          </>
        ) : (
          <p className="rounded-[14px] border border-[#34c759]/30 bg-[#34c759]/10 px-4 py-3 text-center text-[13px] text-[#5ee07f]">
            Rider disabled OTP verification in Safety settings. Confirm rider identity and start the ride.
          </p>
        )}

        {error && (
          <div
            role="alert"
            className="mt-3 flex items-center justify-center gap-2 rounded-[12px] border border-[#ff453a]/35 bg-[#ff453a]/12 px-3 py-2 text-[12.5px] text-[#ffb4b0]"
          >
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="mt-5 grid grid-cols-2 gap-3">
          <AppleButton variant="neutralDark" disabled={submitting || verified} onClick={onCancel}>
            Cancel Ride
          </AppleButton>
          <AppleButton
            type="submit"
            variant="primary"
            disabled={(otpRequired && otp.length !== 6) || verified}
            loading={submitting}
            loadingText={otpRequired ? 'Verifying…' : 'Starting…'}
          >
            Start Ride
          </AppleButton>
        </div>
      </form>
    </div>
  )
}
