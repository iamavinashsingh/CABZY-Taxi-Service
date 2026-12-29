import { createContext, useCallback, useEffect, useMemo, useState } from 'react'
import { io } from 'socket.io-client'
import { getStoredToken } from '@/lib/api'

export const SocketContext = createContext(null)

const socketUrl = import.meta.env.VITE_BASE_URL || 'http://localhost:3000'

const socket = io(socketUrl, {
  transports: ['websocket', 'polling'],
  withCredentials: true,
  autoConnect: false,
  reconnectionAttempts: 8,
  reconnectionDelay: 1200,
})

const SocketProvider = ({ children }) => {
  const [connected, setConnected] = useState(socket.connected)

  const syncSocketAuth = useCallback(() => {
    const token = getStoredToken()
    socket.auth = token ? { token } : {}
    if (token && !socket.connected) {
      socket.connect()
    } else if (!token && socket.connected) {
      socket.disconnect()
    }
  }, [])

  const emitJoin = useCallback((userType, userId) => {
    const token = getStoredToken()
    if (!userId || !userType || !token) return
    socket.auth = { token }
    if (!socket.connected) {
      socket.connect()
    }
    socket.emit('join', { userType, userId, token })
  }, [])

  useEffect(() => {
    const onConnect = () => setConnected(true)
    const onDisconnect = () => setConnected(false)

    socket.on('connect', onConnect)
    socket.on('disconnect', onDisconnect)

    syncSocketAuth()

    return () => {
      socket.off('connect', onConnect)
      socket.off('disconnect', onDisconnect)
    }
  }, [syncSocketAuth])

  const value = useMemo(
    () => ({ socket, connected, syncSocketAuth, emitJoin }),
    [connected, syncSocketAuth, emitJoin]
  )

  return (
    <SocketContext.Provider value={value}>
      {children}
    </SocketContext.Provider>
  )
}

export default SocketProvider
