import { createContext, useCallback, useMemo, useState } from 'react'

export const CaptainDataContext = createContext(null)

const CaptainContext = ({ children }) => {
  const [captain, setCaptain] = useState(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState(null)

  const updateCaptain = useCallback((captainData) => {
    setCaptain(captainData)
  }, [])

  const clearCaptain = useCallback(() => {
    setCaptain(null)
    setError(null)
  }, [])

  const value = useMemo(
    () => ({
      captain,
      setCaptain,
      isLoading,
      setIsLoading,
      error,
      setError,
      updateCaptain,
      clearCaptain,
    }),
    [captain, isLoading, error, updateCaptain, clearCaptain]
  )

  return (
    <CaptainDataContext.Provider value={value}>
      {children}
    </CaptainDataContext.Provider>
  )
}

export default CaptainContext
