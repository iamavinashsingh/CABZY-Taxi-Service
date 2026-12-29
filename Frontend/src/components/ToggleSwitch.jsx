import { cn } from '@/lib/utils'

export default function ToggleSwitch({ checked = false, onChange, disabled = false, label = 'Availability' }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => !disabled && onChange?.(!checked)}
      className={cn(
        'relative inline-flex h-[32px] w-[54px] shrink-0 items-center rounded-full p-[3px] transition-all duration-300 ease-apple focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-on-dark',
        checked ? 'bg-[#34c759]' : 'bg-white/[0.18]',
        disabled && 'opacity-50 cursor-not-allowed'
      )}
    >
      <span
        className={cn(
          'inline-block h-[26px] w-[26px] rounded-full bg-white shadow-[0_2px_6px_rgba(0,0,0,0.3)] transition-transform duration-300 ease-apple',
          checked ? 'translate-x-[22px]' : 'translate-x-0'
        )}
      />
    </button>
  )
}
