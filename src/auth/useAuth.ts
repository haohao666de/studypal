import { useContext } from 'react'
import { AuthContext } from './context'
import type { AuthState } from './types'

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext)
  if (ctx === null) {
    throw new Error('useAuth must be used within an <AuthProvider>')
  }
  return ctx
}
