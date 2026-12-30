import { useState } from 'react'
import { Phone, ShieldAlert, MessageSquare, X } from 'lucide-react'
import { api } from '@/lib/api'
import { useToast } from '@/context/ToastContext'
import { getErrorMessage } from '@/lib/utils'
import AppleButton from '@/components/apple/AppleButton'

export default function SosButton({
  role = 'user',
  rideId = null,
  coords = null,
  audioNoteAttached = false,
  tone = 'light',
}) {
  const isDark = tone === 'dark'
  const endpoint = role === 'captain' ? '/captains/sos' : '/users/sos'
  const toast = useToast()

  const [open, setOpen] = useState(false)
  const [sending, setSending] = useState(false)
  const [alertResult, setAlertResult] = useState(null)

  const handleTrigger = async () => {
    setSending(true)
    try {
      const res = await api.post(endpoint, {
        rideId: rideId || undefined,
        location: coords || undefined,
        audioNoteAttached,
      })
      setAlertResult(res.data)
      toast.error('SOS alert logged. Call 112 immediately if in danger.')
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not trigger SOS alert.'))
    } finally {
      setSending(false)
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setAlertResult(null)
          setOpen(true)
        }}
        className="inline-flex h-10 items-center justify-center gap-1.5 rounded-full border border-[#ff3b30]/45 bg-[#ff3b30]/12 px-4 text-[13px] font-semibold text-[#d70015] transition-transform active:scale-95"
      >
        <ShieldAlert className="h-4 w-4 text-[#ff3b30]" />
        SOS
      </button>

      {open && (
        <div className="fixed inset-0 z-[960] flex items-center justify-center bg-black/60 p-4">
          <div
            className={`w-full max-w-[420px] rounded-[24px] border p-6 space-y-4 ${
              isDark
                ? 'border-white/[0.12] bg-[#1d1d1f] text-white'
                : 'border-[#e0e0e0] bg-white text-[#1d1d1f]'
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#ff3b30]/15 text-[#ff3b30]">
                  <ShieldAlert className="h-5 w-5" />
                </span>
                <div>
                  <h3 className="text-[18px] font-semibold">Emergency SOS</h3>
                  <p className={`text-[12.5px] ${isDark ? 'text-white/60' : 'text-[#6e6e73]'}`}>
                    24×7 helpline &amp; trusted contact alert
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close SOS"
                className={isDark ? 'text-white/60 hover:text-white' : 'text-[#6e6e73] hover:text-[#1d1d1f]'}
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {!alertResult ? (
              <>
                <p className={`text-[13.5px] leading-relaxed ${isDark ? 'text-white/75' : 'text-[#454549]'}`}>
                  Pressing confirm logs an SOS safety alert with your active ride and GPS location in Cabzy, and prepares instant call/SMS shortcuts.
                </p>
                <div className="flex flex-col gap-2.5 pt-1">
                  <AppleButton
                    variant="danger"
                    loading={sending}
                    loadingText="Logging SOS…"
                    onClick={handleTrigger}
                    className="w-full bg-[#ff3b30] text-white border-[#ff3b30] hover:bg-[#e03227]"
                  >
                    Trigger SOS Alert
                  </AppleButton>
                  <a
                    href="tel:112"
                    className={`inline-flex h-11 items-center justify-center gap-2 rounded-full border text-[14px] font-semibold ${
                      isDark
                        ? 'border-white/15 bg-white/[0.06] text-white hover:bg-white/[0.1]'
                        : 'border-[#d2d2d7] bg-[#f5f5f7] text-[#1d1d1f] hover:bg-[#e8e8ed]'
                    }`}
                  >
                    <Phone className="h-4 w-4" />
                    Call Emergency 112
                  </a>
                </div>
              </>
            ) : (
              <div className="space-y-3">
                <div className="rounded-2xl border border-[#ff3b30]/30 bg-[#ff3b30]/10 p-3.5 text-[13px]">
                  <p className="font-semibold text-[#ff3b30]">SOS alert logged</p>
                  <p className={`mt-1 text-[12px] ${isDark ? 'text-white/75' : 'text-[#333333]'}`}>
                    Alert ID: {String(alertResult.alert?._id || '').slice(-8).toUpperCase()}
                  </p>
                </div>

                <a
                  href="tel:112"
                  className="flex h-11 items-center justify-center gap-2 rounded-full bg-[#ff3b30] text-[14px] font-semibold text-white hover:bg-[#e03227]"
                >
                  <Phone className="h-4 w-4" />
                  Call 112 Now
                </a>

                {alertResult.smsHref && (
                  <a
                    href={alertResult.smsHref}
                    className={`flex h-11 items-center justify-center gap-2 rounded-full border text-[14px] font-semibold ${
                      isDark
                        ? 'border-white/15 bg-white/[0.08] text-white'
                        : 'border-[#0066cc]/40 bg-[#0066cc]/10 text-[#0066cc]'
                    }`}
                  >
                    <MessageSquare className="h-4 w-4" />
                    Send SMS to Trusted Contact
                  </a>
                )}

                <p className={`text-[11.5px] ${isDark ? 'text-white/50' : 'text-[#6e6e73]'}`}>
                  {alertResult.note}
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  )
}
