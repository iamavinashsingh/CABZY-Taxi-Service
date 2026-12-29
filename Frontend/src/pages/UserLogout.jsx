import { useContext, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { api, clearSession } from '@/lib/api'
import { UserDataContext } from '@/context/UserContext'
import { SocketContext } from '@/context/SocketContext'
import CabzyLoadingScreen from '@/components/mobility/CabzyLoadingScreen'

export const UserLogout = () => {
  const navigate = useNavigate()
  const { clearUser } = useContext(UserDataContext)
  const { syncSocketAuth } = useContext(SocketContext)

  useEffect(() => {
    let active = true
    api
      .get('/users/logout')
      .catch(() => {
        // Proceed with client session clear even if server token already expired
      })
      .finally(() => {
        if (!active) return
        clearSession()
        clearUser()
        syncSocketAuth()
        navigate('/login', { replace: true })
      })

    return () => {
      active = false
    }
  }, [navigate, clearUser, syncSocketAuth])

  return <CabzyLoadingScreen message="Signing you out" tone="light" />
}

export default UserLogout
