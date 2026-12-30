import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  History,
  IndianRupee,
  LogOut,
  Route,
  Search,
  Trophy,
  User,
} from 'lucide-react'
import { api } from '@/lib/api'
import {
  formatCurrency,
  formatDateTime,
  formatDistance,
  formatDuration,
  getPersonName,
} from '@/lib/utils'
import { CabzyLogo } from '@/components/mobility/CabzyBrand'
import Avatar from '@/components/mobility/Avatar'
import RouteLine from '@/components/mobility/RouteLine'
import StatusBadge from '@/components/mobility/StatusBadge'
import EmptyState from '@/components/mobility/EmptyState'
import TripReceiptModal from '@/components/mobility/TripReceiptModal'

const PERIODS = [
  { key: 'day', label: 'Today' },
  { key: 'week', label: '7 Days' },
  { key: 'month', label: '30 Days' },
]

const STATUS_FILTERS = [
  { key: 'all', label: 'All Trips' },
  { key: 'completed', label: 'Completed' },
  { key: 'cancelled', label: 'Cancelled' },
  { key: 'ongoing', label: 'Ongoing' },
]

export default function CaptainHistory() {
  const [period, setPeriod] = useState('week')
  const [earnings, setEarnings] = useState(null)
  const [earningsLoading, setEarningsLoading] = useState(true)

  const [rides, setRides] = useState([])
  const [summary, setSummary] = useState({
    total: 0,
    completed: 0,
    cancelled: 0,
    grossFare: 0,
    totalEarnings: 0,
    totalDistance: 0,
  })
  const [ridesLoading, setRidesLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [hasMore, setHasMore] = useState(false)
  const [totalFiltered, setTotalFiltered] = useState(0)
  const [error, setError] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [selectedRide, setSelectedRide] = useState(null)

  const PAGE_SIZE = 10

  useEffect(() => {
    let active = true
    setEarningsLoading(true)
    api
      .get('/captains/earnings', { params: { period } })
      .then((res) => {
        if (active) setEarnings(res.data || null)
      })
      .catch(() => {
        if (active) setEarnings(null)
      })
      .finally(() => {
        if (active) setEarningsLoading(false)
      })
    return () => {
      active = false
    }
  }, [period])

  const loadHistory = useCallback(
    (skipCount = 0, append = false) => {
      if (append) {
        setLoadingMore(true)
      } else {
        setRidesLoading(true)
      }
      setError('')
      api
        .get('/rides/captain/history', {
          params: {
            status: statusFilter,
            search: search.trim() || undefined,
            limit: PAGE_SIZE,
            skip: skipCount,
          },
        })
        .then((res) => {
          const batch = Array.isArray(res.data?.rides) ? res.data.rides : []
          setRides((prev) => (append ? [...prev, ...batch] : batch))
          setHasMore(Boolean(res.data?.hasMore))
          setTotalFiltered(Number(res.data?.totalFiltered ?? batch.length) || 0)
          if (res.data?.summary) setSummary(res.data.summary)
        })
        .catch(() => {
          if (!append) setError('Could not load trip history right now.')
        })
        .finally(() => {
          if (append) setLoadingMore(false)
          else setRidesLoading(false)
        })
    },
    [statusFilter, search]
  )

  useEffect(() => {
    const timer = window.setTimeout(() => loadHistory(0, false), search ? 260 : 0)
    return () => window.clearTimeout(timer)
  }, [loadHistory, search])

  const daily = Array.isArray(earnings?.dailyBreakdown) ? earnings.dailyBreakdown : []
  const maxDaily = Math.max(1, ...daily.map((d) => Number(d.netEarnings) || 0))

  return (
    <div className="min-h-screen bg-[#0f1115] text-white">
      {/* Sticky Dark Header */}
      <header className="sticky top-0 z-30 border-b border-white/[0.08] bg-[#16181d]/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-[1160px] items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <Link
              to="/captain-home"
              aria-label="Back to captain console"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-white/[0.06] text-white transition-colors hover:bg-white/[0.12]"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <Link to="/captain-home" className="hidden sm:block">
              <CabzyLogo tone="dark" size="sm" subtitle="Captain Console" />
            </Link>
          </div>

          <nav className="flex items-center gap-1 rounded-full border border-white/[0.1] bg-[#1d1d1f] p-1">
            <Link
              to="/captain/account"
              className="flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[13px] font-medium text-white/60 transition-colors hover:text-white"
            >
              <User className="h-3.5 w-3.5" />
              Account
            </Link>
            <Link
              to="/captain/history"
              className="flex items-center gap-1.5 rounded-full bg-white/[0.12] px-3.5 py-1.5 text-[13px] font-semibold text-white"
            >
              <History className="h-3.5 w-3.5 text-primary-on-dark" />
              Trips &amp; Earnings
            </Link>
          </nav>

          <Link
            to="/captains/logout"
            className="flex items-center gap-1.5 rounded-full border border-white/15 px-3 py-1.5 text-[13px] font-medium text-white/70 transition-colors hover:bg-white/[0.08] hover:text-white"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Sign out</span>
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-[1160px] px-4 py-6 sm:px-6 sm:py-8 space-y-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="font-display text-[28px] font-semibold tracking-[-0.025em]">
              Trips &amp; Earnings
            </h1>
            <p className="text-[14px] text-white/55">
              Track net 75% captain earnings, daily breakdowns, and every trip receipt.
            </p>
          </div>
          <div className="flex gap-1 rounded-full border border-white/[0.1] bg-[#1d1d1f] p-1 self-start sm:self-auto">
            {PERIODS.map((p) => (
              <button
                key={p.key}
                type="button"
                onClick={() => setPeriod(p.key)}
                className={`rounded-full px-3.5 py-1.5 text-[12.5px] font-semibold transition-colors ${
                  period === p.key ? 'bg-primary-on-dark text-black' : 'text-white/65 hover:text-white'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        {/* Earnings KPIs */}
        <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="apple-card-dark bg-[#1d1d1f] p-4">
            <div className="flex items-center justify-between text-white/50">
              <span className="text-[11.5px] font-semibold uppercase tracking-[0.06em]">Net Earnings</span>
              <IndianRupee className="h-4 w-4 text-primary-on-dark" />
            </div>
            {earningsLoading ? (
              <div className="mt-3 h-7 w-24 rounded skeleton-dark" />
            ) : (
              <p className="mt-2 font-mono text-[24px] font-semibold text-primary-on-dark tabular">
                {formatCurrency(earnings?.netEarnings ?? 0)}
              </p>
            )}
          </div>
          <div className="apple-card-dark bg-[#1d1d1f] p-4">
            <div className="flex items-center justify-between text-white/50">
              <span className="text-[11.5px] font-semibold uppercase tracking-[0.06em]">Gross Fares</span>
              <Trophy className="h-4 w-4 text-white/50" />
            </div>
            {earningsLoading ? (
              <div className="mt-3 h-7 w-24 rounded skeleton-dark" />
            ) : (
              <p className="mt-2 font-mono text-[24px] font-semibold tabular">
                {formatCurrency(earnings?.grossFare ?? 0)}
              </p>
            )}
          </div>
          <div className="apple-card-dark bg-[#1d1d1f] p-4">
            <div className="flex items-center justify-between text-white/50">
              <span className="text-[11.5px] font-semibold uppercase tracking-[0.06em]">Completed Trips</span>
              <CheckCircle2 className="h-4 w-4 text-[#5ee07f]" />
            </div>
            {earningsLoading ? (
              <div className="mt-3 h-7 w-14 rounded skeleton-dark" />
            ) : (
              <p className="mt-2 font-mono text-[24px] font-semibold tabular">
                {earnings?.totalRides ?? 0}
              </p>
            )}
          </div>
          <div className="apple-card-dark bg-[#1d1d1f] p-4">
            <div className="flex items-center justify-between text-white/50">
              <span className="text-[11.5px] font-semibold uppercase tracking-[0.06em]">Distance</span>
              <Route className="h-4 w-4 text-white/50" />
            </div>
            {earningsLoading ? (
              <div className="mt-3 h-7 w-20 rounded skeleton-dark" />
            ) : (
              <p className="mt-2 font-mono text-[24px] font-semibold tabular">
                {earnings?.totalDistance ?? 0} km
              </p>
            )}
          </div>
        </section>

        {/* Daily Breakdown Bar Chart */}
        {!earningsLoading && daily.length > 0 && (
          <section className="apple-card-dark bg-[#1d1d1f] p-5">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-[15px] font-semibold">Daily Net Earnings Breakdown</h2>
              <span className="text-[12px] text-white/50">
                All-time total: {formatCurrency(summary.totalEarnings)} ({summary.completed} trips)
              </span>
            </div>
            <div className="flex h-36 items-end gap-2 sm:gap-3">
              {daily.map((d) => {
                const heightPct = Math.max(8, Math.round(((Number(d.netEarnings) || 0) / maxDaily) * 100))
                return (
                  <div key={d.date} className="flex flex-1 flex-col items-center gap-1.5 min-w-0">
                    <span className="font-mono text-[10.5px] text-white/65 tabular truncate">
                      ₹{d.netEarnings}
                    </span>
                    <div className="flex h-24 w-full items-end justify-center">
                      <div
                        style={{ height: `${heightPct}%` }}
                        className="w-full max-w-[44px] rounded-t-lg bg-primary-on-dark/85 transition-all"
                        title={`${d.date}: ${d.rides} trips · ${formatCurrency(d.netEarnings)}`}
                      />
                    </div>
                    <span className="font-mono text-[10px] text-white/45">{String(d.date).slice(5)}</span>
                  </div>
                )
              })}
            </div>
          </section>
        )}

        {/* Search & Filters */}
        <section className="apple-card-dark flex flex-col gap-3 bg-[#1d1d1f] p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-white/40" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search pickup or destination…"
              className="apple-input-dark h-11 pl-10 text-[14.5px]"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            {STATUS_FILTERS.map((s) => (
              <button
                key={s.key}
                type="button"
                onClick={() => setStatusFilter(s.key)}
                className={`rounded-full px-3.5 py-2 text-[12.5px] font-medium transition-colors ${
                  statusFilter === s.key
                    ? 'bg-primary-on-dark text-black'
                    : 'border border-white/[0.1] bg-[#272729] text-white/65 hover:text-white'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>
        </section>

        {/* Trip Cards */}
        <section>
          {ridesLoading && (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="h-44 rounded-[18px] skeleton-dark" />
              ))}
            </div>
          )}

          {!ridesLoading && error && (
            <div className="apple-card-dark bg-[#1d1d1f] p-8">
              <EmptyState icon={Clock} tone="dark" title="History unavailable" description={error} />
            </div>
          )}

          {!ridesLoading && !error && rides.length === 0 && (
            <div className="apple-card-dark bg-[#1d1d1f] p-8">
              <EmptyState
                icon={History}
                tone="dark"
                title="No matching trips"
                description="Go online from the Captain Console to accept your next ride."
              />
            </div>
          )}

          {!ridesLoading && !error && rides.length > 0 && (
            <>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {rides.map((ride) => {
                  const netPayout = Math.round((Number(ride.fare) || 0) * 0.75)
                  return (
                    <button
                      key={ride._id}
                      type="button"
                      onClick={() => setSelectedRide(ride)}
                      className="apple-card-dark flex flex-col justify-between bg-[#1d1d1f] p-5 text-left transition-colors hover:border-primary-on-dark/50 hover:bg-[#242529]"
                    >
                      <div>
                        <div className="mb-3 flex items-center justify-between gap-2">
                          <StatusBadge status={ride.status} tone="dark" />
                          <span className="text-[12px] text-white/45">
                            {formatDateTime(ride.completedAt || ride.createdAt)}
                          </span>
                        </div>
                        <RouteLine pickup={ride.pickup} destination={ride.destination} tone="dark" compact />
                      </div>

                      <div className="mt-4 flex items-center justify-between gap-3 border-t border-white/[0.08] pt-3">
                        <div className="flex min-w-0 items-center gap-2.5">
                          <Avatar person={ride.user} fallback="RD" size="xs" tone="dark" />
                          <div className="min-w-0">
                            <p className="truncate text-[12.5px] font-medium text-white capitalize">
                              {getPersonName(ride.user, 'Cabzy Rider')}
                            </p>
                            <p className="truncate font-mono text-[11px] text-white/50">
                              {formatDistance(ride.distance)} · {formatDuration(ride.duration)}
                            </p>
                          </div>
                        </div>
                        <div className="shrink-0 text-right">
                          <p className="font-mono text-[17px] font-semibold text-primary-on-dark tabular">
                            {ride.status === 'completed' ? formatCurrency(netPayout) : formatCurrency(ride.fare)}
                          </p>
                          <p className="text-[11px] text-white/45">
                            {ride.status === 'completed' ? 'Net 75% payout' : 'Trip fare'}
                          </p>
                        </div>
                      </div>
                    </button>
                  )
                })}
              </div>

              <div className="apple-card-dark mt-4 flex flex-col items-center justify-center gap-2.5 bg-[#1d1d1f] p-5 text-center">
                <p className="text-[12.5px] text-white/55">
                  Showing <span className="font-semibold text-white">{rides.length}</span> of{' '}
                  <span className="font-semibold text-white">{totalFiltered}</span> trips
                </p>
                {hasMore && (
                  <button
                    type="button"
                    disabled={loadingMore}
                    onClick={() => loadHistory(rides.length, true)}
                    className="apple-btn-neutral-dark h-10 px-6 text-[13.5px] font-medium gap-2"
                  >
                    {loadingMore && <span className="btn-spinner" aria-hidden="true" />}
                    <span>{loadingMore ? 'Loading more trips…' : 'Load more'}</span>
                  </button>
                )}
              </div>
            </>
          )}
        </section>
      </main>

      <TripReceiptModal
        ride={selectedRide}
        role="captain"
        onClose={() => setSelectedRide(null)}
      />
    </div>
  )
}
