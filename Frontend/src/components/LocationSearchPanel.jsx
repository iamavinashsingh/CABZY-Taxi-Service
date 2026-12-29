import { Crosshair, MapPin, Search } from 'lucide-react'
import EmptyState from './mobility/EmptyState'

export default function LocationSearchPanel({
  suggestions = [],
  loading = false,
  query = '',
  activeField,
  onSelectSuggestion,
  onUseCurrentLocation,
  locatingCurrent = false,
}) {
  const showMinCharsHint = query.trim().length > 0 && query.trim().length < 3

  return (
    <div className="space-y-1.5">
      {activeField === 'pickup' && onUseCurrentLocation && (
        <button
          type="button"
          onClick={onUseCurrentLocation}
          disabled={locatingCurrent}
          className="flex w-full items-center gap-3 rounded-2xl border border-primary/20 bg-primary/[0.06] px-3.5 py-3 text-left transition-colors hover:bg-primary/[0.11] disabled:opacity-60"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary">
            <Crosshair className={`h-4 w-4 ${locatingCurrent ? 'animate-spin' : ''}`} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[14px] font-semibold text-mineral-900">
              {locatingCurrent ? 'Pinpointing your location…' : 'Use current GPS location'}
            </span>
            <span className="block text-[12px] text-mineral-500">
              Auto-fill pickup from device location
            </span>
          </span>
        </button>
      )}

      {loading && (
        <div className="space-y-2 py-2">
          {[0, 1, 2].map((idx) => (
            <div key={idx} className="flex items-center gap-3 px-2 py-2">
              <div className="h-9 w-9 shrink-0 rounded-lg skeleton-light" />
              <div className="flex-1 space-y-2">
                <div className="h-3.5 w-2/3 rounded skeleton-light" />
                <div className="h-3 w-4/5 rounded skeleton-light" />
              </div>
            </div>
          ))}
        </div>
      )}

      {!loading && showMinCharsHint && (
        <p className="px-2 py-3 text-center text-[13px] text-mineral-500">
          Keep typing — enter at least 3 characters to search places.
        </p>
      )}

      {!loading && !showMinCharsHint && query.trim().length >= 3 && suggestions.length === 0 && (
        <EmptyState
          icon={Search}
          title="No matching places"
          description="Try a nearby landmark, street name, or neighborhood."
          className="py-6"
        />
      )}

      {!loading && suggestions.length > 0 && (
        <ul className="divide-y divide-mineral-100" role="listbox" aria-label="Address suggestions">
          {suggestions.map((elem, idx) => (
            <li key={`${elem.title}-${idx}`}>
              <button
                type="button"
                onClick={() => onSelectSuggestion(elem)}
                className="group flex w-full items-start gap-3 rounded-xl px-2.5 py-3 text-left transition-colors hover:bg-mineral-50"
              >
                <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-canvas-parchment text-ink-muted-80 transition-colors group-hover:bg-primary group-hover:text-white">
                  <MapPin className="h-4 w-4" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[14px] font-medium text-mineral-900">
                    {elem.title}
                  </span>
                  {elem.address && elem.address !== elem.title && (
                    <span className="mt-0.5 block truncate text-[12.5px] text-mineral-500">
                      {elem.address}
                    </span>
                  )}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
