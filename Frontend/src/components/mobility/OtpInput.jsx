import { useRef } from 'react'
import { motion } from 'framer-motion'
import { CheckCircle2 } from 'lucide-react'
import { cn } from '@/lib/utils'

export default function OtpInput({
  value = '',
  onChange,
  length = 6,
  error = false,
  success = false,
  disabled = false,
  tone = 'dark',
  compact = false,
}) {
  const inputsRef = useRef([])
  const digits = Array.from({ length }, (_, idx) => value[idx] || '')
  const isDark = tone === 'dark'

  const updateAt = (index, char) => {
    const clean = char.replace(/\D/g, '')
    const nextDigits = [...digits]
    nextDigits[index] = clean.slice(-1)
    onChange(nextDigits.join(''))
  }

  const handleChange = (index, e) => {
    const raw = e.target.value.replace(/\D/g, '')
    if (!raw) {
      updateAt(index, '')
      return
    }
    if (raw.length > 1) {
      const next = (value.slice(0, index) + raw).slice(0, length)
      onChange(next)
      inputsRef.current[Math.min(index + raw.length, length - 1)]?.focus()
      return
    }
    updateAt(index, raw)
    if (index < length - 1) {
      inputsRef.current[index + 1]?.focus()
    }
  }

  const handleKeyDown = (index, e) => {
    if (e.key === 'Backspace') {
      if (digits[index]) {
        updateAt(index, '')
      } else if (index > 0) {
        inputsRef.current[index - 1]?.focus()
        updateAt(index - 1, '')
      }
      e.preventDefault()
    } else if (e.key === 'ArrowLeft' && index > 0) {
      inputsRef.current[index - 1]?.focus()
    } else if (e.key === 'ArrowRight' && index < length - 1) {
      inputsRef.current[index + 1]?.focus()
    }
  }

  const handlePaste = (e) => {
    e.preventDefault()
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, length)
    if (!pasted) return
    onChange(pasted)
    inputsRef.current[Math.min(pasted.length, length - 1)]?.focus()
  }

  return (
    <div className="flex w-full flex-col items-center gap-2.5">
      <motion.div
        animate={error ? { x: [0, -6, 6, -4, 4, 0] } : { x: 0 }}
        transition={{ duration: 0.3 }}
        className={cn(
          'grid w-full grid-cols-6',
          compact ? 'max-w-[270px] gap-1.5' : 'max-w-[330px] gap-2'
        )}
        onPaste={handlePaste}
      >
        {digits.map((digit, index) => (
          <input
            key={index}
            ref={(el) => { inputsRef.current[index] = el }}
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            autoComplete={index === 0 ? 'one-time-code' : 'off'}
            maxLength={length}
            disabled={disabled || success}
            value={digit}
            aria-label={`OTP digit ${index + 1}`}
            onChange={(e) => handleChange(index, e)}
            onKeyDown={(e) => handleKeyDown(index, e)}
            onFocus={(e) => e.target.select()}
            className={cn(
              'w-full min-w-0 rounded-[10px] border text-center font-mono font-semibold tabular outline-none transition-[border-color,box-shadow,background-color] duration-150',
              compact ? 'h-11 text-[17px]' : 'h-[52px] text-[22px]',
              isDark
                ? 'bg-[#1c1c1e] text-white border-[#3a3a3c] focus:border-primary-on-dark focus:ring-[3px] focus:ring-primary-on-dark/25'
                : 'bg-white text-ink border-[#d2d2d7] focus:border-primary-focus focus:ring-[3px] focus:ring-primary-focus/20',
              digit && !error && !success && (isDark ? 'border-primary-on-dark' : 'border-primary'),
              error && 'border-[#ff3b30] ring-2 ring-[#ff3b30]/20',
              success && 'border-[#34c759] bg-[#34c759]/10 text-[#34c759]',
              disabled && 'opacity-60'
            )}
          />
        ))}
      </motion.div>

      {success && (
        <motion.div
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
          className="flex items-center gap-1.5 text-[13px] font-medium text-[#34c759]"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>OTP verified</span>
        </motion.div>
      )}
    </div>
  )
}
