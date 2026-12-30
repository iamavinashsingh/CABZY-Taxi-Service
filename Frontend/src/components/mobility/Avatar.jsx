import { useEffect, useState } from 'react'
import { cn, getInitials } from '@/lib/utils'

/**
 * Reusable profile avatar supporting uploaded image URLs/data-URLs
 * with crisp initials fallback when missing or failed to load.
 */
export default function Avatar({
  person,
  src,
  fallback = 'CZ',
  size = 'md',
  shape = 'circle',
  tone = 'light',
  className,
  alt,
}) {
  const [imgFailed, setImgFailed] = useState(false)
  const resolvedSrc = src !== undefined ? src : person?.avatar || ''

  useEffect(() => {
    setImgFailed(false)
  }, [resolvedSrc])

  const sizeClasses = {
    xs: 'h-7 w-7 text-[10px]',
    sm: 'h-8 w-8 text-[11px]',
    md: 'h-10 w-10 text-[13px]',
    lg: 'h-12 w-12 text-[15px]',
    xl: 'h-20 w-20 text-[24px]',
    '2xl': 'h-24 w-24 text-[28px]',
  }

  const shapeClasses = {
    circle: 'rounded-full',
    rounded: 'rounded-2xl',
  }

  const toneClasses =
    tone === 'dark'
      ? 'bg-white/[0.1] text-white border border-white/15'
      : 'bg-[#1d1d1f] text-white border border-black/[0.08]'

  const showImg = Boolean(resolvedSrc) && !imgFailed

  return (
    <span
      className={cn(
        'relative inline-flex shrink-0 items-center justify-center overflow-hidden font-semibold select-none',
        sizeClasses[size] || sizeClasses.md,
        shapeClasses[shape] || shapeClasses.circle,
        toneClasses,
        className
      )}
    >
      {showImg ? (
        <img
          src={resolvedSrc}
          alt={alt || person?.fullname?.firstname || 'Profile photo'}
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover"
        />
      ) : (
        getInitials(person, fallback)
      )}
    </span>
  )
}
