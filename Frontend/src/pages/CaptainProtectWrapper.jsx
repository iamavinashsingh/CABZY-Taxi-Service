import { useContext, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { CaptainDataContext } from '@/context/CaptainContext'
import { SocketContext } from '@/context/SocketContext'
import { api, clearSession, getStoredToken } from '@/lib/api'
import CabzyLoadingScreen from '@/components/mobility/CabzyLoadingScreen'

export default function CaptainProtectWrapper({ children }) {
  const navigate = useNavigate()
  const { captain, setCaptain, clearCaptain } = useContext(CaptainDataContext)
  const { syncSocketAuth } = useContext(SocketContext)
  const token = getStoredToken()
  const [isLoading, setIsLoading] = useState(!captain?._id)

  useEffect(() => {
    if (!token) {
      navigate('/captain-login', { replace: true })
      return
    }

    if (captain?._id) {
      setIsLoading(false)
      syncSocketAuth()
      return
    }

    let cancelled = false
    api
      .get('/captains/profile')
      .then((response) => {
        if (cancelled) return
        setCaptain(response.data.captain)
        syncSocketAuth()
        setIsLoading(false)
      })
      .catch(() => {
        if (cancelled) return
        clearSession()
        clearCaptain()
        navigate('/captain-login', { replace: true })
      })

    return () => {
      cancelled = true
    }
  }, [token, captain?._id, setCaptain, clearCaptain, navigate, syncSocketAuth])

  if (isLoading) {
    return <CabzyLoadingScreen message="Opening captain console" tone="dark" />
  }

  return children
}
