import { cn } from '@/lib/utils'

const CONFIG = {
  online: {
    label: 'Online',
    dot: 'bg-[#34c759]',
    pulse: true,
    light: 'bg-[#34c759]/10 text-[#1d7a36]',
    dark: 'bg-[#34c759]/15 text-[#5ee07f]',
  },
  offline: {
    label: 'Offline',
    dot: 'bg-[#86868b]',
    pulse: false,
    light: 'bg-[#f5f5f7] text-[#333333]',
    dark: 'bg-[#333336] text-[#cccccc]',
  },
  pending: {
    label: 'Matching',
    dot: 'bg-[#0066cc]',
    pulse: true,
    light: 'bg-[#0066cc]/10 text-[#0066cc]',
    dark: 'bg-[#2997ff]/15 text-[#2997ff]',
  },
  accepted: {
    label: 'Confirmed',
    dot: 'bg-[#0066cc]',
    pulse: true,
    light: 'bg-[#0066cc]/10 text-[#0066cc]',
    dark: 'bg-[#2997ff]/15 text-[#2997ff]',
  },
  ongoing: {
    label: 'In Transit',
    dot: 'bg-[#34c759]',
    pulse: true,
    light: 'bg-[#34c759]/10 text-[#1d7a36]',
    dark: 'bg-[#34c759]/15 text-[#5ee07f]',
  },
  completed: {
    label: 'Completed',
    dot: 'bg-[#0066cc]',
    pulse: false,
    light: 'bg-[#f5f5f7] text-[#333333]',
    dark: 'bg-[#333336] text-white',
  },
  cancelled: {
    label: 'Cancelled',
    dot: 'bg-[#ff3b30]',
    pulse: false,
    light: 'bg-[#ff3b30]/10 text-[#d70015]',
    dark: 'bg-[#ff3b30]/15 text-[#ff6961]',
  },
}

export default function StatusBadge({ status = 'offline', label, tone = 'light', className }) {
  const cfg = CONFIG[status] || CONFIG.offline
  const isDark = tone === 'dark'

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[12px] font-medium whitespace-nowrap',
        isDark ? cfg.dark : cfg.light,
        className
      )}
    >
      <span className="relative flex h-2 w-2 items-center justify-center">
        {cfg.pulse && (
          <span className={cn('absolute inline-flex h-full w-full animate-ping rounded-full opacity-60', cfg.dot)} />
        )}
        <span className={cn('relative inline-flex h-1.5 w-1.5 rounded-full', cfg.dot)} />
      </span>
      {label || cfg.label}
    </span>
  )
}
