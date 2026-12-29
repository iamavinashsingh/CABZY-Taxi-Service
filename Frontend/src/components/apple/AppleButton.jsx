import { cn } from '@/lib/utils'

/**
 * Pure text-only Apple pill/rect button.
 * Zero decorative icons inside text buttons — crisp typography, tactile scale press,
 * minimal inline spinner only while an async action is actively pending.
 */
export default function AppleButton({
  children,
  variant = 'primary',
  size = 'md',
  loading = false,
  loadingText = 'Please wait…',
  disabled = false,
  type = 'button',
  className,
  onClick,
  ...props
}) {
  const variantClass = {
    primary: 'apple-btn-primary',
    primaryLg: 'apple-btn-primary-lg',
    outline: 'apple-btn-outline',
    outlineDark: 'apple-btn-outline-dark',
    dark: 'apple-btn-dark',
    neutralLight: 'apple-btn-neutral-light',
    neutralDark: 'apple-btn-neutral-dark',
    danger: 'apple-btn-danger',
  }[variant] || 'apple-btn-primary'

  const sizeClass = {
    sm: 'h-9 px-4 text-[13px]',
    md: 'h-11 px-6 text-[15px]',
    lg: 'h-12 px-7 text-[17px]',
  }[size] || ''

  return (
    <button
      type={type}
      disabled={disabled || loading}
      onClick={onClick}
      className={cn(variantClass, sizeClass, className)}
      {...props}
    >
      {loading ? (
        <span className="inline-flex items-center gap-2.5">
          <span className="btn-spinner" aria-hidden="true" />
          <span>{loadingText}</span>
        </span>
      ) : (
        children
      )}
    </button>
  )
}
