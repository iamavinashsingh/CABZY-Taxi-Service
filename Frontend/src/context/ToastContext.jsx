import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react'

const ToastContext = createContext(null)

const ICONS = {
  success: CheckCircle2,
  error: AlertCircle,
  info: Info,
}

const STYLES = {
  success: 'bg-[#1d1d1f] text-white border-[#34c759]/40',
  error: 'bg-[#1d1d1f] text-white border-[#ff3b30]/45',
  info: 'bg-[#1d1d1f] text-white border-[#2997ff]/35',
}

const ICON_COLORS = {
  success: 'text-[#34c759]',
  error: 'text-[#ff6961]',
  info: 'text-[#2997ff]',
}

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])
  const idRef = useRef(0)

  const dismiss = useCallback((id) => {
    setToasts((prev) => prev.filter((item) => item.id !== id))
  }, [])

  const toast = useCallback((message, options = {}) => {
    const id = ++idRef.current
    const type = options.type || 'info'
    const duration = options.duration ?? 4000

    setToasts((prev) => [...prev.slice(-2), { id, message, type }])

    if (duration > 0) {
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((item) => item.id !== id))
      }, duration)
    }

    return id
  }, [])

  const value = useMemo(
    () => ({
      toast,
      success: (msg, opts) => toast(msg, { ...opts, type: 'success' }),
      error: (msg, opts) => toast(msg, { ...opts, type: 'error' }),
      info: (msg, opts) => toast(msg, { ...opts, type: 'info' }),
      dismiss,
    }),
    [toast, dismiss]
  )

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        aria-live="polite"
        aria-atomic="true"
        className="pointer-events-none fixed inset-x-0 top-4 z-[1200] flex flex-col items-center gap-2 px-4 sm:items-end sm:px-6"
      >
        <AnimatePresence initial={false}>
          {toasts.map((item) => {
            const Icon = ICONS[item.type] || Info
            return (
              <motion.div
                key={item.id}
                layout
                initial={{ opacity: 0, y: -12, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -8, scale: 0.96 }}
                transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                className={`pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-2xl border px-4 py-3 shadow-cockpit-dark ${STYLES[item.type]}`}
              >
                <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${ICON_COLORS[item.type]}`} />
                <p className="flex-1 text-[13.5px] font-medium leading-snug">{item.message}</p>
                <button
                  type="button"
                  onClick={() => dismiss(item.id)}
                  aria-label="Dismiss notification"
                  className="text-white/40 transition-colors hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </motion.div>
            )
          })}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  )
}

export function useToast() {
  const ctx = useContext(ToastContext)
  if (!ctx) {
    throw new Error('useToast must be used within ToastProvider')
  }
  return ctx
}
