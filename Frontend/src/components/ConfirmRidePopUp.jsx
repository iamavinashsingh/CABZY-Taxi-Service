import { useState } from 'react'
import { AlertCircle, X } from 'lucide-react'
import { api } from '@/lib/api'
import { useToast } from '@/context/ToastContext'
import { formatCurrency, formatDistance, getErrorMessage, getInitials, getPersonName } from '@/lib/utils'
import RouteLine from './mobility/RouteLine'
import OtpInput from './mobility/OtpInput'
import AppleButton from './apple/AppleButton'

export default function ConfirmRidePopUp({ ride, onStarted, onCancel }) {
  const [otp, setOtp] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [verified, setVerified] = useState(false)
  const [error, setError] = useState('')
  const toast = useToast()

  const totalFare = Number(ride?.fare) || 0
  const platformFee = Math.round(totalFare * 0.25)
  const captainEarning = Math.max(0, totalFare - platformFee)

  const submitHandler = async (e) => {
    e.preventDefault()
    if (!ride?._id) return
    const cleanOtp = otp.replace(/\D/g, '')
    if (cleanOtp.length !== 6) {
      setError('Enter the complete 6-digit OTP from your rider.')
      return
    }
    setError('')
    setSubmitting(true)
    try {
      const response = await api.get('/rides/start-ride', {
        params: { rideId: ride._id, otp: cleanOtp },
      })
      setVerified(true)
      toast.success('OTP verified. Trip started.')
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
          <p className="text-[12px] font-semibold text-primary-on-dark">Pickup Verification</p>
          <h3 className="mt-0.5 font-display text-[22px] font-semibold tracking-[-0.02em] text-white">
            Verify OTP &amp; start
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
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#333336] text-[14px] font-semibold text-white">
            {getInitials(ride?.user, 'RD')}
          </div>
          <div className="min-w-0">
            <h4 className="truncate text-[16px] font-semibold text-white capitalize">
              {getPersonName(ride?.user, 'Cabzy Rider')}
            </h4>
            <p className="text-[12.5px] text-[#a1a1a6] tabular">{formatDistance(ride?.distance)} trip</p>
          </div>
        </div>
        <span className="font-mono text-[18px] font-semibold text-white tabular">
          {formatCurrency(totalFare)}
        </span>
      </div>

      <div className="mt-3 rounded-[16px] border border-white/[0.1] bg-[#1c1c1e] p-4">
        <RouteLine pickup={ride?.pickup} destination={ride?.destination} tone="dark" compact />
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
            disabled={otp.length !== 6 || verified}
            loading={submitting}
            loadingText="Verifying…"
          >
            Start Ride
          </AppleButton>
        </div>
      </form>
    </div>
  )
}
