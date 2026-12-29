import { useContext } from 'react'
import { Clock, IndianRupee, Route, Trophy } from 'lucide-react'
import { CaptainDataContext } from '@/context/CaptainContext'
import ToggleSwitch from './ToggleSwitch'
import StatusBadge from './mobility/StatusBadge'
import FareOdometer from './apple/FareOdometer'
import { getInitials, getPersonName, getVehicleMeta } from '@/lib/utils'

export default function CaptainDetails({
  isOnline = false,
  toggling = false,
  onToggleOnline,
  stats = null,
  statsLoading = false,
}) {
  const { captain } = useContext(CaptainDataContext)
  const vehicle = getVehicleMeta(captain?.vehicle?.vehicleType)
  const vehicleSummary = [
    captain?.vehicle?.color,
    captain?.vehicle?.model || vehicle.shortName,
    captain?.vehicle?.plate,
  ]
    .filter(Boolean)
    .join(' · ')

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3.5">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-white/15 bg-white/[0.08] text-[15px] font-semibold text-white">
            {getInitials(captain, 'CP')}
          </div>
          <div className="min-w-0">
            <h2 className="truncate text-[17px] font-semibold text-white capitalize">
              {getPersonName(captain, 'Captain')}
            </h2>
            <p className="truncate font-mono text-[12px] text-white/50">
              {vehicleSummary || 'Vehicle details pending'}
            </p>
          </div>
        </div>

        <ToggleSwitch
          checked={isOnline}
          disabled={toggling}
          onChange={onToggleOnline}
          label={isOnline ? 'Go offline' : 'Go online'}
        />
      </div>

      <div
        className={`flex items-center justify-between rounded-2xl border px-3.5 py-2.5 text-[13px] transition-colors ${
          isOnline
            ? 'border-primary-on-dark/30 bg-primary-on-dark/12 text-white'
            : 'border-white/[0.1] bg-white/[0.04] text-white/60'
        }`}
      >
        <StatusBadge status={isOnline ? 'online' : 'offline'} tone="dark" />
        <span className="text-[12.5px] font-medium">
          {isOnline ? 'Live GPS broadcasting' : 'Toggle on to receive rides'}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-[16px] border border-white/[0.1] bg-[#272729] p-4">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-white/45">
              Today earned
            </span>
            <IndianRupee className="h-4 w-4 text-primary-on-dark" />
          </div>
          {statsLoading ? (
            <div className="mt-3 h-7 w-20 rounded skeleton-dark" />
          ) : (
            <div className="mt-2.5 text-[22px] font-semibold text-primary-on-dark">
              <FareOdometer value={stats?.todayEarned ?? 0} />
            </div>
          )}
        </div>

        <div className="rounded-[16px] border border-white/[0.1] bg-[#272729] p-4">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-white/45">
              Total earned
            </span>
            <Trophy className="h-4 w-4 text-white/45" />
          </div>
          {statsLoading ? (
            <div className="mt-3 h-7 w-20 rounded skeleton-dark" />
          ) : (
            <div className="mt-2.5 text-[22px] font-semibold text-white">
              <FareOdometer value={stats?.totalEarned ?? 0} />
            </div>
          )}
        </div>

        <div className="rounded-[16px] border border-white/[0.1] bg-[#272729] p-4">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-white/45">
              Kms driven
            </span>
            <Route className="h-4 w-4 text-white/45" />
          </div>
          {statsLoading ? (
            <div className="mt-3 h-7 w-16 rounded skeleton-dark" />
          ) : (
            <p className="mt-2.5 font-mono text-[22px] font-semibold text-white tabular">
              {stats?.totalDistance ?? 0}
            </p>
          )}
        </div>

        <div className="rounded-[16px] border border-white/[0.1] bg-[#272729] p-4">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-white/45">
              Trips done
            </span>
            <Clock className="h-4 w-4 text-white/45" />
          </div>
          {statsLoading ? (
            <div className="mt-3 h-7 w-12 rounded skeleton-dark" />
          ) : (
            <p className="mt-2.5 font-mono text-[22px] font-semibold text-white tabular">
              {stats?.totalRides ?? 0}
            </p>
          )}
        </div>
      </div>
    </div>
  )
}
