import { useContext, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { UserDataContext } from '@/context/UserContext'
import { SocketContext } from '@/context/SocketContext'
import { api, clearSession, getStoredToken } from '@/lib/api'
import CabzyLoadingScreen from '@/components/mobility/CabzyLoadingScreen'

export default function UserProtectWrapper({ children }) {
  const navigate = useNavigate()
  const { user, setUser, clearUser } = useContext(UserDataContext)
  const { syncSocketAuth } = useContext(SocketContext)
  const token = getStoredToken()
  const [isLoading, setIsLoading] = useState(!user?._id)

  useEffect(() => {
    if (!token) {
      navigate('/login', { replace: true })
      return
    }

    if (user?._id) {
      setIsLoading(false)
      syncSocketAuth()
      return
    }

    let cancelled = false
    api
      .get('/users/profile')
      .then((response) => {
        if (cancelled) return
        setUser(response.data)
        syncSocketAuth()
        setIsLoading(false)
      })
      .catch(() => {
        if (cancelled) return
        clearSession()
        clearUser()
        navigate('/login', { replace: true })
      })

    return () => {
      cancelled = true
    }
  }, [token, user?._id, setUser, clearUser, navigate, syncSocketAuth])

  if (isLoading) {
    return <CabzyLoadingScreen message="Loading your rider cockpit" tone="light" />
  }

  return children
}
