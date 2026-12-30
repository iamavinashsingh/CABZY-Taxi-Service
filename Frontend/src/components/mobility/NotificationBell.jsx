import { useCallback, useContext, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { Bell, CheckCheck, FileText, Receipt, ShieldAlert, Wallet, X } from 'lucide-react'
import { api } from '@/lib/api'
import { SocketContext } from '@/context/SocketContext'
import { useToast } from '@/context/ToastContext'
import { formatDateTime } from '@/lib/utils'

const CATEGORY_ICON = {
  ride: Bell,
  receipt: Receipt,
  safety: ShieldAlert,
  earnings: Wallet,
  document: FileText,
  promo: Bell,
}

const VIEWPORT_MARGIN = 12

export default function NotificationBell({ role = 'user', tone = 'light' }) {
  const isDark = tone === 'dark'
  const basePath = role === 'captain' ? '/captains/notifications' : '/users/notifications'
  const { socket } = useContext(SocketContext)
  const toast = useToast()
  const buttonRef = useRef(null)

  const [open, setOpen] = useState(false)
  const [items, setItems] = useState([])
  const [unread, setUnread] = useState(0)
  const [loading, setLoading] = useState(false)
  const [panelStyle, setPanelStyle] = useState({
    top: 64,
    left: VIEWPORT_MARGIN,
    width: 340,
    maxListHeight: 340,
  })

  const computePosition = useCallback(() => {
    if (typeof window === 'undefined' || !buttonRef.current) return
    const rect = buttonRef.current.getBoundingClientRect()
    const vw = window.innerWidth
    const vh = window.innerHeight

    const isMobile = vw < 640
    const width = isMobile
      ? Math.max(240, vw - VIEWPORT_MARGIN * 2)
      : Math.min(360, vw - VIEWPORT_MARGIN * 2)

    const preferredLeft = isMobile ? VIEWPORT_MARGIN : rect.right - width
    const clampedLeft = Math.min(
      Math.max(VIEWPORT_MARGIN, preferredLeft),
      Math.max(VIEWPORT_MARGIN, vw - width - VIEWPORT_MARGIN)
    )

    const preferredTop = rect.bottom + 8
    const clampedTop = Math.min(
      Math.max(VIEWPORT_MARGIN, preferredTop),
      Math.max(VIEWPORT_MARGIN, vh - 220)
    )

    const headerHeight = 52
    const availableHeight = vh - clampedTop - VIEWPORT_MARGIN - headerHeight
    const maxListHeight = Math.max(160, Math.min(400, availableHeight))

    setPanelStyle({
      top: Math.round(clampedTop),
      left: Math.round(clampedLeft),
      width: Math.round(width),
      maxListHeight: Math.round(maxListHeight),
    })
  }, [])

  const fetchList = useCallback(() => {
    setLoading(true)
    api
      .get(basePath)
      .then((res) => {
        setItems(Array.isArray(res.data?.notifications) ? res.data.notifications : [])
        setUnread(Number(res.data?.unreadCount) || 0)
      })
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [basePath])

  useEffect(() => {
    fetchList()
  }, [fetchList])

  useLayoutEffect(() => {
    if (!open) return undefined
    computePosition()
    const onResizeOrScroll = () => computePosition()
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setOpen(false)
    }
    window.addEventListener('resize', onResizeOrScroll)
    window.addEventListener('scroll', onResizeOrScroll, true)
    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.removeEventListener('resize', onResizeOrScroll)
      window.removeEventListener('scroll', onResizeOrScroll, true)
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [open, computePosition])

  useEffect(() => {
    const onNotif = (notif) => {
      if (!notif?._id) return
      setItems((prev) => [notif, ...prev].slice(0, 50))
      setUnread((c) => c + 1)
      if (notif.category === 'safety') {
        toast.error(notif.title || 'Safety alert')
      } else {
        toast.info(notif.title || 'New notification')
      }
    }

    socket.on('notification', onNotif)
    return () => {
      socket.off('notification', onNotif)
    }
  }, [socket, toast])

  const markRead = async (id) => {
    try {
      await api.patch(`${basePath}/${id}/read`)
      setItems((prev) => prev.map((n) => (n._id === id ? { ...n, read: true } : n)))
      setUnread((c) => Math.max(0, c - 1))
    } catch {
      // non-fatal
    }
  }

  const markAllRead = async () => {
    try {
      await api.patch(`${basePath}/read-all`)
      setItems((prev) => prev.map((n) => ({ ...n, read: true })))
      setUnread(0)
    } catch {
      // non-fatal
    }
  }

  const handleToggle = () => {
    const nextOpen = !open
    if (nextOpen) {
      computePosition()
      fetchList()
    }
    setOpen(nextOpen)
  }

  const overlay = (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.14 }}
            onClick={() => setOpen(false)}
            className="fixed inset-0 z-[1100] bg-black/25 sm:bg-black/10"
          />
          <motion.div
            role="dialog"
            aria-modal="false"
            aria-label="Notifications"
            initial={{ opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.98 }}
            transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
            style={{
              top: panelStyle.top,
              left: panelStyle.left,
              width: panelStyle.width,
            }}
            className={`fixed z-[1120] overflow-hidden rounded-[20px] border shadow-[0_18px_48px_rgba(0,0,0,0.22)] ${
              isDark
                ? 'border-white/[0.14] bg-[#1d1d1f] text-white'
                : 'border-[#e0e0e0] bg-white text-[#1d1d1f]'
            }`}
          >
            <div
              className={`flex items-center justify-between gap-2 border-b px-4 py-3 ${
                isDark ? 'border-white/[0.08]' : 'border-[#e8e8ed]'
              }`}
            >
              <span className="text-[14px] font-semibold">Notifications</span>
              <div className="flex items-center gap-2.5">
                {unread > 0 && (
                  <button
                    type="button"
                    onClick={markAllRead}
                    className={`inline-flex items-center gap-1 whitespace-nowrap text-[11.5px] font-medium ${
                      isDark ? 'text-primary-on-dark' : 'text-[#0066cc]'
                    }`}
                  >
                    <CheckCheck className="h-3.5 w-3.5" />
                    Mark all
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Close notifications"
                  className={isDark ? 'text-white/55 hover:text-white' : 'text-[#6e6e73] hover:text-[#1d1d1f]'}
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div
              style={{ maxHeight: panelStyle.maxListHeight }}
              className="overflow-y-auto overscroll-contain"
            >
              {loading && items.length === 0 ? (
                <div className="p-5 text-center text-[13px] opacity-60">Loading…</div>
              ) : items.length === 0 ? (
                <div className="p-6 text-center text-[13px] opacity-60">You are all caught up.</div>
              ) : (
                items.map((n) => {
                  const Icon = CATEGORY_ICON[n.category] || Bell
                  return (
                    <button
                      key={n._id}
                      type="button"
                      onClick={() => !n.read && markRead(n._id)}
                      className={`flex w-full items-start gap-3 border-b px-4 py-3 text-left transition-colors last:border-b-0 ${
                        isDark
                          ? `border-white/[0.06] ${n.read ? 'opacity-65' : 'bg-white/[0.04]'}`
                          : `border-[#f0f0f3] ${n.read ? 'opacity-70' : 'bg-[#0066cc]/[0.04]'}`
                      }`}
                    >
                      <span
                        className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
                          n.category === 'safety'
                            ? 'bg-[#ff3b30]/15 text-[#ff3b30]'
                            : isDark
                              ? 'bg-primary-on-dark/15 text-primary-on-dark'
                              : 'bg-[#0066cc]/10 text-[#0066cc]'
                        }`}
                      >
                        <Icon className="h-4 w-4" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <p className="truncate text-[13px] font-semibold">{n.title}</p>
                          {!n.read && (
                            <span
                              className={`h-2 w-2 shrink-0 rounded-full ${
                                isDark ? 'bg-primary-on-dark' : 'bg-[#0066cc]'
                              }`}
                            />
                          )}
                        </div>
                        <p
                          className={`mt-0.5 break-words text-[12px] leading-snug ${
                            isDark ? 'text-white/65' : 'text-[#6e6e73]'
                          }`}
                        >
                          {n.body}
                        </p>
                        <p className={`mt-1 text-[10.5px] ${isDark ? 'text-white/40' : 'text-[#86868b]'}`}>
                          {formatDateTime(n.createdAt)}
                        </p>
                      </div>
                    </button>
                  )
                })
              )}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  )

  return (
    <div className="relative">
      <button
        ref={buttonRef}
        type="button"
        onClick={handleToggle}
        aria-label="Notifications"
        aria-expanded={open}
        title="Notifications"
        className={`relative flex h-9 w-9 items-center justify-center rounded-full transition-colors ${
          isDark
            ? 'text-white/70 hover:bg-white/[0.08] hover:text-white'
            : 'text-mineral-600 hover:bg-mineral-100 hover:text-mineral-900'
        }`}
      >
        <Bell className="h-[18px] w-[18px]" />
        {unread > 0 && (
          <span className="absolute right-0.5 top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#ff3b30] px-1 text-[10px] font-bold text-white">
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>

      {typeof document !== 'undefined' ? createPortal(overlay, document.body) : null}
    </div>
  )
}
