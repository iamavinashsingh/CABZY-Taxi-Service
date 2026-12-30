import { cn } from '@/lib/utils'

/**
 * Clean light/dark preference switch row matching Cabzy's Apple-style utility language.
 */
export default function SettingToggleRow({
  icon: Icon,
  title,
  description,
  checked = false,
  onChange,
  disabled = false,
  tone = 'light',
}) {
  const isDark = tone === 'dark'

  return (
    <div
      className={cn(
        'flex items-center justify-between gap-4 py-3.5',
        isDark ? 'border-b border-white/[0.08] last:border-b-0' : 'border-b border-[#e8e8ed] last:border-b-0'
      )}
    >
      <div className="flex min-w-0 items-start gap-3">
        {Icon && (
          <span
            className={cn(
              'mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl',
              isDark ? 'bg-white/[0.06] text-primary-on-dark' : 'bg-[#f5f5f7] text-[#0066cc]'
            )}
          >
            <Icon className="h-[17px] w-[17px]" />
          </span>
        )}
        <div className="min-w-0">
          <p className={cn('text-[14.5px] font-medium', isDark ? 'text-white' : 'text-[#1d1d1f]')}>
            {title}
          </p>
          {description && (
            <p className={cn('mt-0.5 text-[12.5px] leading-snug', isDark ? 'text-white/55' : 'text-[#6e6e73]')}>
              {description}
            </p>
          )}
        </div>
      </div>

      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={title}
        disabled={disabled}
        onClick={() => !disabled && onChange?.(!checked)}
        className={cn(
          'relative inline-flex h-[28px] w-[48px] shrink-0 items-center rounded-full p-[3px] transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2',
          isDark ? 'focus-visible:ring-primary-on-dark' : 'focus-visible:ring-primary-focus',
          checked ? 'bg-[#34c759]' : isDark ? 'bg-white/[0.18]' : 'bg-[#d2d2d7]',
          disabled && 'opacity-50 cursor-not-allowed'
        )}
      >
        <span
          className={cn(
            'inline-block h-[22px] w-[22px] rounded-full bg-white shadow-sm transition-transform duration-200',
            checked ? 'translate-x-[20px]' : 'translate-x-0'
          )}
        />
      </button>
    </div>
  )
}
