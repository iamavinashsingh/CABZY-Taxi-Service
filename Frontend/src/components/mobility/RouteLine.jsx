import { cn } from '@/lib/utils'

export default function RouteLine({
  pickup,
  destination,
  tone = 'light',
  animated = false,
  compact = false,
  className,
}) {
  const isDark = tone === 'dark'

  return (
    <div className={cn('relative flex gap-3.5', className)}>
      <div className="flex flex-col items-center py-1.5" aria-hidden="true">
        <span
          className={cn(
            'relative flex h-3 w-3 items-center justify-center rounded-full ring-4',
            isDark ? 'bg-primary-on-dark ring-primary-on-dark/20' : 'bg-primary ring-primary/15'
          )}
        >
          <span className="h-1.5 w-1.5 rounded-full bg-white" />
        </span>

        <div
          className={cn(
            'relative my-1 w-[2px] flex-1 overflow-hidden rounded-full',
            compact ? 'min-h-[22px]' : 'min-h-[28px]',
            isDark ? 'bg-white/15' : 'bg-black/[0.1]'
          )}
        >
          {animated && (
            <span
              className={cn(
                'route-travel absolute inset-x-0 top-0 h-1/2 rounded-full',
                isDark ? 'bg-primary-on-dark' : 'bg-primary'
              )}
            />
          )}
        </div>

        <span
          className={cn(
            'h-3 w-3 rounded-[3px]',
            isDark ? 'bg-white ring-4 ring-white/10' : 'bg-ink ring-4 ring-black/[0.08]'
          )}
        />
      </div>

      <div className={cn('flex flex-1 min-w-0 flex-col justify-between', compact ? 'gap-2.5' : 'gap-4')}>
        <div className="min-w-0">
          {!compact && (
            <p className={cn('text-[11px] font-semibold uppercase tracking-[0.08em]', isDark ? 'text-white/45' : 'text-ink-muted-48')}>
              Pickup
            </p>
          )}
          <p className={cn('truncate text-[14.5px] font-medium leading-snug', isDark ? 'text-white/95' : 'text-ink')}>
            {pickup || 'Pickup location'}
          </p>
        </div>

        <div className="min-w-0">
          {!compact && (
            <p className={cn('text-[11px] font-semibold uppercase tracking-[0.08em]', isDark ? 'text-white/45' : 'text-ink-muted-48')}>
              Destination
            </p>
          )}
          <p className={cn('truncate text-[14.5px] font-medium leading-snug', isDark ? 'text-white/95' : 'text-ink')}>
            {destination || 'Destination'}
          </p>
        </div>
      </div>
    </div>
  )
}
