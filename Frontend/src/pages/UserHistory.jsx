import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowLeft,
  Clock,
  History,
  LogOut,
  Route,
  Search,
  User,
  Wallet,
  CheckCircle2,
  XCircle,
} from 'lucide-react'
import { api } from '@/lib/api'
import {
  formatCurrency,
  formatDateTime,
  formatDistance,
  formatDuration,
  getPersonName,
  getVehicleMeta,
} from '@/lib/utils'
import { CabzyLogo } from '@/components/mobility/CabzyBrand'
import Avatar from '@/components/mobility/Avatar'
import RouteLine from '@/components/mobility/RouteLine'
import StatusBadge from '@/components/mobility/StatusBadge'
import EmptyState from '@/components/mobility/EmptyState'
import TripReceiptModal from '@/components/mobility/TripReceiptModal'

const STATUS_FILTERS = [
  { key: 'all', label: 'All Rides' },
  { key: 'completed', label: 'Completed' },
  { key: 'cancelled', label: 'Cancelled' },
  { key: 'ongoing', label: 'Ongoing' },
]

const VEHICLE_FILTERS = [
  { key: 'all', label: 'All Vehicles' },
  { key: 'car', label: 'Cabzy Go' },
  { key: 'auto', label: 'Cabzy Auto' },
  { key: 'bike', label: 'Cabzy Bike' },
]

export default function UserHistory() {
  const navigate = useNavigate()
  const [rides, setRides] = useState([])
  const [summary, setSummary] = useState({
    total: 0,
    completed: 0,
    cancelled: 0,
    totalSpent: 0,
    totalDistance: 0,
  })
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [hasMore, setHasMore] = useState(false)
  const [totalFiltered, setTotalFiltered] = useState(0)
  const [error, setError] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [vehicleFilter, setVehicleFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [selectedRide, setSelectedRide] = useState(null)

  const PAGE_SIZE = 10

  const loadHistory = useCallback(
    (skipCount = 0, append = false) => {
      if (append) {
        setLoadingMore(true)
      } else {
        setLoading(true)
      }
      setError('')
      api
        .get('/rides/history', {
          params: {
            status: statusFilter,
            vehicleType: vehicleFilter,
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
          if (!append) setError('Could not load your ride history right now.')
        })
        .finally(() => {
          if (append) setLoadingMore(false)
          else setLoading(false)
        })
    },
    [statusFilter, vehicleFilter, search]
  )

  useEffect(() => {
    const timer = window.setTimeout(() => loadHistory(0, false), search ? 260 : 0)
    return () => window.clearTimeout(timer)
  }, [loadHistory, search])

  const handleRebook = (ride) => {
    setSelectedRide(null)
    navigate('/home', {
      state: {
        rebook: {
          pickup: ride.pickup,
          destination: ride.destination,
          pickupCoords: ride.pickupCoords,
          destinationCoords: ride.destinationCoords,
        },
      },
    })
  }

  return (
    <div className="min-h-screen bg-[#f5f5f7] text-[#1d1d1f]">
      {/* Sticky Top Header */}
      <header className="sticky top-0 z-30 border-b border-[#e0e0e0] bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-[1160px] items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <Link
              to="/home"
              aria-label="Back to dashboard"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-[#e0e0e0] bg-[#f5f5f7] text-[#1d1d1f] transition-colors hover:bg-[#e8e8ed]"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <Link to="/home" className="hidden sm:block">
              <CabzyLogo tone="light" size="sm" subtitle="Rider" />
            </Link>
          </div>

          <nav className="flex items-center gap-1 rounded-full border border-[#e0e0e0] bg-[#f5f5f7] p-1">
            <Link
              to="/account"
              className="flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[13px] font-medium text-[#6e6e73] transition-colors hover:text-[#1d1d1f]"
            >
              <User className="h-3.5 w-3.5" />
              Account
            </Link>
            <Link
              to="/history"
              className="flex items-center gap-1.5 rounded-full bg-white px-3.5 py-1.5 text-[13px] font-semibold text-[#1d1d1f] shadow-sm"
            >
              <History className="h-3.5 w-3.5 text-[#0066cc]" />
              Ride History
            </Link>
          </nav>

          <Link
            to="/users/logout"
            className="flex items-center gap-1.5 rounded-full border border-[#e0e0e0] px-3 py-1.5 text-[13px] font-medium text-[#6e6e73] transition-colors hover:bg-[#f5f5f7] hover:text-[#1d1d1f]"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Sign out</span>
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-[1160px] px-4 py-6 sm:px-6 sm:py-8 space-y-6">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="font-display text-[28px] font-semibold tracking-[-0.025em]">
              Ride History
            </h1>
            <p className="text-[14px] text-[#6e6e73]">
              Review every past trip, download receipts, or rebook your favorite routes.
            </p>
          </div>
          <Link
            to="/home"
            className="apple-btn-primary h-10 px-5 text-[14px] self-start sm:self-auto"
          >
            Book a New Ride
          </Link>
        </div>

        {/* KPI Summary Cards */}
        <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="apple-card-light p-4">
            <div className="flex items-center justify-between text-[#6e6e73]">
              <span className="text-[11.5px] font-semibold uppercase tracking-[0.06em]">Total Rides</span>
              <Clock className="h-4 w-4 text-[#0066cc]" />
            </div>
            <p className="mt-2 font-mono text-[24px] font-semibold tabular">{summary.total}</p>
          </div>
          <div className="apple-card-light p-4">
            <div className="flex items-center justify-between text-[#6e6e73]">
              <span className="text-[11.5px] font-semibold uppercase tracking-[0.06em]">Completed</span>
              <CheckCircle2 className="h-4 w-4 text-[#34c759]" />
            </div>
            <p className="mt-2 font-mono text-[24px] font-semibold tabular">{summary.completed}</p>
          </div>
          <div className="apple-card-light p-4">
            <div className="flex items-center justify-between text-[#6e6e73]">
              <span className="text-[11.5px] font-semibold uppercase tracking-[0.06em]">Total Spent</span>
              <Wallet className="h-4 w-4 text-[#0066cc]" />
            </div>
            <p className="mt-2 font-mono text-[24px] font-semibold tabular">
              {formatCurrency(summary.totalSpent)}
            </p>
          </div>
          <div className="apple-card-light p-4">
            <div className="flex items-center justify-between text-[#6e6e73]">
              <span className="text-[11.5px] font-semibold uppercase tracking-[0.06em]">Distance</span>
              <Route className="h-4 w-4 text-[#6e6e73]" />
            </div>
            <p className="mt-2 font-mono text-[24px] font-semibold tabular">
              {summary.totalDistance} km
            </p>
          </div>
        </section>

        {/* Search & Filters */}
        <section className="apple-card-light space-y-3 p-4">
          <div className="flex flex-col gap-3 md:flex-row md:items-center">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#86868b]" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search pickup or destination…"
                className="apple-input-light h-11 pl-10 text-[14.5px]"
              />
            </div>

            <div className="flex flex-wrap gap-2">
              {VEHICLE_FILTERS.map((v) => (
                <button
                  key={v.key}
                  type="button"
                  onClick={() => setVehicleFilter(v.key)}
                  className={`rounded-full px-3.5 py-2 text-[12.5px] font-medium transition-colors ${
                    vehicleFilter === v.key
                      ? 'bg-[#1d1d1f] text-white'
                      : 'border border-[#e0e0e0] bg-[#f5f5f7] text-[#333333] hover:bg-white'
                  }`}
                >
                  {v.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap gap-2 border-t border-[#e8e8ed] pt-3">
            {STATUS_FILTERS.map((s) => (
              <button
                key={s.key}
                type="button"
                onClick={() => setStatusFilter(s.key)}
                className={`rounded-full px-3.5 py-1.5 text-[12.5px] font-medium transition-colors ${
                  statusFilter === s.key
                    ? 'bg-[#0066cc] text-white'
                    : 'bg-[#f5f5f7] text-[#6e6e73] hover:bg-[#e8e8ed] hover:text-[#1d1d1f]'
                }`}
              >
                {s.label}
                {s.key === 'cancelled' && summary.cancelled > 0 && (
                  <span className="ml-1.5 inline-flex items-center gap-0.5 text-[11px] opacity-80">
                    <XCircle className="h-3 w-3" /> {summary.cancelled}
                  </span>
                )}
              </button>
            ))}
          </div>
        </section>

        {/* Ride List */}
        <section className="space-y-3">
          {loading && (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="h-44 rounded-[18px] skeleton-light" />
              ))}
            </div>
          )}

          {!loading && error && (
            <div className="apple-card-light p-8">
              <EmptyState icon={Clock} tone="light" title="History unavailable" description={error} />
            </div>
          )}

          {!loading && !error && rides.length === 0 && (
            <div className="apple-card-light p-8">
              <EmptyState
                icon={History}
                tone="light"
                title="No matching rides"
                description="Try clearing your search filters, or book your first Cabzy ride."
              />
            </div>
          )}

          {!loading && !error && rides.length > 0 && (
            <>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {rides.map((ride) => {
                  const vehicle = getVehicleMeta(ride.vehicleType || ride.captain?.vehicle?.vehicleType)
                  return (
                    <button
                      key={ride._id}
                      type="button"
                      onClick={() => setSelectedRide(ride)}
                      className="apple-card-light flex flex-col justify-between p-5 text-left transition-colors hover:border-[#0066cc]/50 hover:bg-[#fafafc]"
                    >
                      <div>
                        <div className="mb-3 flex items-center justify-between gap-2">
                          <StatusBadge status={ride.status} tone="light" />
                          <span className="text-[12px] text-[#6e6e73]">
                            {formatDateTime(ride.completedAt || ride.createdAt)}
                          </span>
                        </div>

                        <div className="flex items-start gap-3">
                          <div className="flex h-12 w-16 shrink-0 items-center justify-center rounded-xl border border-[#e8e8ed] bg-[#f5f5f7] p-1">
                            <img
                              src={vehicle.image}
                              alt={vehicle.name}
                              className="h-full w-full object-contain mix-blend-multiply"
                            />
                          </div>
                          <div className="min-w-0 flex-1">
                            <RouteLine pickup={ride.pickup} destination={ride.destination} compact />
                          </div>
                        </div>
                      </div>

                      <div className="mt-4 flex items-center justify-between gap-3 border-t border-[#e8e8ed] pt-3">
                        <div className="flex min-w-0 items-center gap-2.5">
                          {ride.captain ? (
                            <>
                              <Avatar person={ride.captain} fallback="CP" size="xs" />
                              <div className="min-w-0">
                                <p className="truncate text-[12.5px] font-medium text-[#1d1d1f] capitalize">
                                  {getPersonName(ride.captain, 'Captain')}
                                </p>
                                <p className="truncate font-mono text-[11px] text-[#6e6e73]">
                                  {formatDistance(ride.distance)} · {formatDuration(ride.duration)}
                                </p>
                              </div>
                            </>
                          ) : (
                            <span className="text-[12px] text-[#6e6e73] tabular">
                              {vehicle.name} · {formatDistance(ride.distance)} · {formatDuration(ride.duration)}
                            </span>
                          )}
                        </div>

                        <div className="shrink-0 text-right">
                          <p className="font-mono text-[17px] font-semibold tabular">
                            {formatCurrency(ride.fare)}
                          </p>
                          <p className="text-[11px] font-medium text-[#0066cc]">View details</p>
                        </div>
                      </div>
                    </button>
                  )
                })}
              </div>

              <div className="apple-card-light flex flex-col items-center justify-center gap-2.5 p-5 text-center">
                <p className="text-[12.5px] text-[#6e6e73]">
                  Showing <span className="font-semibold text-[#1d1d1f]">{rides.length}</span> of{' '}
                  <span className="font-semibold text-[#1d1d1f]">{totalFiltered}</span> rides
                </p>
                {hasMore && (
                  <button
                    type="button"
                    disabled={loadingMore}
                    onClick={() => loadHistory(rides.length, true)}
                    className="apple-btn-neutral-light h-10 px-6 text-[13.5px] font-medium gap-2"
                  >
                    {loadingMore && <span className="btn-spinner" aria-hidden="true" />}
                    <span>{loadingMore ? 'Loading more rides…' : 'Load more'}</span>
                  </button>
                )}
              </div>
            </>
          )}
        </section>
      </main>

      <TripReceiptModal
        ride={selectedRide}
        role="user"
        onClose={() => setSelectedRide(null)}
        onRebook={handleRebook}
      />
    </div>
  )
}
