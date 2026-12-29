import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Clock, X } from 'lucide-react'
import { api } from '@/lib/api'
import { formatCurrency, formatDateTime, formatDistance, formatDuration } from '@/lib/utils'
import RouteLine from './mobility/RouteLine'
import StatusBadge from './mobility/StatusBadge'
import EmptyState from './mobility/EmptyState'

export default function RideHistoryDrawer({ open, onClose, role = 'user' }) {
  const [rides, setRides] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const isDark = role === 'captain'

  useEffect(() => {
    if (!open) return
    let active = true
    setLoading(true)
    setError('')

    const endpoint = role === 'captain' ? '/rides/captain/history' : '/rides/history'
    api
      .get(endpoint)
      .then((res) => {
        if (!active) return
        setRides(res.data?.rides || [])
      })
      .catch(() => {
        if (!active) return
        setError('Could not load ride history right now.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [open, role])

  useEffect(() => {
    if (!open) return undefined
    const onKey = (e) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 z-[900] bg-black/45"
          />
          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-label="Recent rides"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
            className={`fixed right-0 top-0 bottom-0 z-[950] flex w-full max-w-[420px] flex-col border-l shadow-cockpit-dark ${
              isDark
                ? 'bg-obsidian-950 border-white/10 text-white'
                : 'bg-white border-mineral-200 text-mineral-900'
            }`}
          >
            <div
              className={`safe-top flex items-center justify-between border-b px-5 pb-4 pt-5 ${
                isDark ? 'border-white/10' : 'border-mineral-200/80'
              }`}
            >
              <div>
                <h2 className="text-[18px] font-semibold tracking-tight">Recent Rides</h2>
                <p className={`text-[12.5px] ${isDark ? 'text-white/50' : 'text-mineral-500'}`}>
                  {role === 'captain' ? 'Your completed & active trips' : 'Your Cabzy trip history'}
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close ride history"
                className={`flex h-10 w-10 items-center justify-center rounded-full border transition-colors ${
                  isDark
                    ? 'border-white/10 bg-white/[0.05] text-white/70 hover:bg-white/10 hover:text-white'
                    : 'border-mineral-200 bg-mineral-50 text-mineral-600 hover:bg-mineral-100 hover:text-mineral-900'
                }`}
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3">
              {loading && (
                <div className="space-y-3">
                  {[0, 1, 2].map((i) => (
                    <div
                      key={i}
                      className={`h-36 rounded-2xl ${isDark ? 'skeleton-dark' : 'skeleton-light'}`}
                    />
                  ))}
                </div>
              )}

              {!loading && error && (
                <EmptyState
                  icon={Clock}
                  tone={isDark ? 'dark' : 'light'}
                  title="History unavailable"
                  description={error}
                />
              )}

              {!loading && !error && rides.length === 0 && (
                <EmptyState
                  icon={Clock}
                  tone={isDark ? 'dark' : 'light'}
                  title="No rides yet"
                  description={
                    role === 'captain'
                      ? 'Go online to accept your first trip request.'
                      : 'Book your first Cabzy trip to see receipts and routes here.'
                  }
                />
              )}

              {!loading &&
                !error &&
                rides.map((ride) => (
                  <div
                    key={ride._id}
                    className={`rounded-2xl border p-4 transition-colors ${
                      isDark
                        ? 'bg-obsidian-850 border-white/[0.08]'
                        : 'bg-mineral-50/70 border-mineral-200/80'
                    }`}
                  >
                    <div className="mb-3 flex items-center justify-between gap-2">
                      <StatusBadge status={ride.status} tone={isDark ? 'dark' : 'light'} />
                      <span className={`text-[12px] ${isDark ? 'text-white/45' : 'text-mineral-500'}`}>
                        {formatDateTime(ride.createdAt)}
                      </span>
                    </div>

                    <RouteLine
                      pickup={ride.pickup}
                      destination={ride.destination}
                      tone={isDark ? 'dark' : 'light'}
                      compact
                    />

                    <div
                      className={`mt-3 flex items-center justify-between border-t pt-3 text-[13px] ${
                        isDark ? 'border-white/[0.08]' : 'border-mineral-200/80'
                      }`}
                    >
                      <span className={`tabular ${isDark ? 'text-white/55' : 'text-mineral-500'}`}>
                        {formatDistance(ride.distance)} · {formatDuration(ride.duration)}
                      </span>
                      <span className="font-mono text-[15px] font-semibold tabular">
                        {formatCurrency(ride.fare)}
                      </span>
                    </div>
                  </div>
                ))}
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  )
}
