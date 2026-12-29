import { cn } from '@/lib/utils'

export default function EmptyState({
  title,
  description,
  icon: Icon,
  tone = 'light',
  action,
  className,
}) {
  const isDark = tone === 'dark'

  return (
    <div className={cn('flex flex-col items-center justify-center px-6 py-10 text-center', className)}>
      <div
        className={cn(
          'mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border',
          isDark
            ? 'bg-white/[0.05] border-white/[0.1] text-white/60'
            : 'bg-mineral-50 border-mineral-200 text-mineral-500'
        )}
      >
        {Icon ? <Icon className="h-6 w-6" /> : null}
      </div>
      <h4 className={cn('text-[15px] font-semibold', isDark ? 'text-white' : 'text-mineral-900')}>
        {title}
      </h4>
      {description && (
        <p className={cn('mt-1 max-w-[260px] text-[13px] leading-relaxed', isDark ? 'text-white/50' : 'text-mineral-500')}>
          {description}
        </p>
      )}
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}
