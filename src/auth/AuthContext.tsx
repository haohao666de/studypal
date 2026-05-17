import { useCallback, useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import * as authApi from '../api/auth'
import { LOGOUT_EVENT } from '../api/client'
import { getMe } from '../api/users'
import { AuthContext } from './context'
import { clearTokens, getAccess, getRefresh, setTokens } from './storage'
import type { AuthState, User } from './types'

export function AuthProvider({ children }: { children: ReactNode }) {
  // Start in loading state only if we have a token to validate.
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState<boolean>(() => getAccess() !== null)

  const refreshUser = useCallback(async () => {
    try {
      const me = await getMe()
      setUser(me)
    } catch {
      setUser(null)
      clearTokens()
    }
  }, [])

  // Bootstrap: resolve user from existing token on mount, then settle loading.
  useEffect(() => {
    if (!getAccess()) return
    let cancelled = false
    const settle = (next: User | null) => {
      if (cancelled) return
      setUser(next)
      setLoading(false)
    }
    getMe()
      .then((me) => settle(me))
      .catch(() => {
        clearTokens()
        settle(null)
      })
    return () => {
      cancelled = true
    }
  }, [])

  // React to forced logout dispatched by the API client (refresh chain failed).
  useEffect(() => {
    const handler = () => setUser(null)
    window.addEventListener(LOGOUT_EVENT, handler)
    return () => window.removeEventListener(LOGOUT_EVENT, handler)
  }, [])

  const login = useCallback(
    async (email: string, password: string) => {
      const pair = await authApi.login(email, password)
      setTokens(pair)
      await refreshUser()
    },
    [refreshUser],
  )

  const register = useCallback(
    async (email: string, password: string) => {
      const pair = await authApi.register(email, password)
      setTokens(pair)
      await refreshUser()
    },
    [refreshUser],
  )

  const logout = useCallback(async () => {
    const refresh = getRefresh()
    if (refresh) {
      try {
        await authApi.logout(refresh)
      } catch {
        // best-effort; local logout must always proceed
      }
    }
    clearTokens()
    setUser(null)
  }, [])

  const value = useMemo<AuthState>(
    () => ({ user, loading, login, register, logout, refreshUser }),
    [user, loading, login, register, logout, refreshUser],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
