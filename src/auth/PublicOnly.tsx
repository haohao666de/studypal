import type { ReactNode } from 'react'
import { Navigate } from 'react-router-dom'
import AuthSplash from './AuthSplash'
import { useAuth } from './useAuth'

function PublicOnly({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth()
  if (loading) return <AuthSplash />
  if (user) return <Navigate to="/" replace />
  return <>{children}</>
}

export default PublicOnly
