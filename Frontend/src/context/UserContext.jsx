import { createContext, useCallback, useMemo, useState } from 'react'

export const UserDataContext = createContext(null)

const UserContext = ({ children }) => {
  const [user, setUser] = useState(null)

  const clearUser = useCallback(() => setUser(null), [])

  const value = useMemo(
    () => ({ user, setUser, clearUser }),
    [user, clearUser]
  )

  return (
    <UserDataContext.Provider value={value}>
      {children}
    </UserDataContext.Provider>
  )
}

export default UserContext
