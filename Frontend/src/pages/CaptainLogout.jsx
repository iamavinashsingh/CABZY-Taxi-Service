import { useContext, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { api, clearSession } from '@/lib/api'
import { CaptainDataContext } from '@/context/CaptainContext'
import { SocketContext } from '@/context/SocketContext'
import CabzyLoadingScreen from '@/components/mobility/CabzyLoadingScreen'

export const CaptainLogout = () => {
  const navigate = useNavigate()
  const { clearCaptain } = useContext(CaptainDataContext)
  const { syncSocketAuth } = useContext(SocketContext)

  useEffect(() => {
    let active = true
    api
      .get('/captains/logout')
      .catch(() => {
        // Clear local session regardless
      })
      .finally(() => {
        if (!active) return
        clearSession()
        clearCaptain()
        syncSocketAuth()
        navigate('/captain-login', { replace: true })
      })

    return () => {
      active = false
    }
  }, [navigate, clearCaptain, syncSocketAuth])

  return <CabzyLoadingScreen message="Signing out safely" tone="dark" />
}

export default CaptainLogout
