import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { ENTRY_KEY } from '../lib/constants'
import { getMode, getStore } from '../lib/store'

const AuthContext = createContext(null)

function readEntry() {
  const value = localStorage.getItem(ENTRY_KEY)
  return value === 'guest' || value === 'staff' ? value : ''
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [ready, setReady] = useState(false)
  const [mode, setModeState] = useState(getMode())
  const [entry, setEntry] = useState(readEntry)

  useEffect(() => {
    let active = true
    async function load() {
      if (!getMode()) {
        if (active) {
          setUser(null)
          setReady(true)
        }
        return
      }
      try {
        const current = await getStore().currentUser()
        if (active) setUser(current)
      } catch {
        if (active) setUser(null)
      } finally {
        if (active) setReady(true)
      }
    }
    load()
    return () => {
      active = false
    }
  }, [mode])

  const value = useMemo(
    () => ({
      user,
      ready,
      mode,
      entry,
      isAdmin: user?.role === 'admin',
      isStaff: Boolean(user),
      chooseEntry(nextEntry) {
        localStorage.setItem(ENTRY_KEY, nextEntry)
        setEntry(nextEntry)
      },
      clearEntry() {
        localStorage.removeItem(ENTRY_KEY)
        setEntry('')
      },
      async refreshMode(nextMode) {
        setModeState(nextMode)
        setReady(false)
        const current = nextMode ? await getStore().currentUser().catch(() => null) : null
        setUser(current)
        setReady(true)
      },
      async login(email, password) {
        const profile = await getStore().login(email, password)
        setUser(profile)
        localStorage.setItem(ENTRY_KEY, 'staff')
        setEntry('staff')
        return profile
      },
      async logout() {
        await getStore().logout()
        setUser(null)
        localStorage.removeItem(ENTRY_KEY)
        setEntry('')
      },
      async createFirstAdmin(payload) {
        const profile = await getStore().createFirstAdmin(payload)
        setUser(profile)
        localStorage.setItem(ENTRY_KEY, 'staff')
        setEntry('staff')
        return profile
      },
    }),
    [user, ready, mode, entry],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  return useContext(AuthContext)
}
