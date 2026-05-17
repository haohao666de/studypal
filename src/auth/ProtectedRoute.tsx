import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import AuthSplash from './AuthSplash'
import { useAuth } from './useAuth'

function ProtectedRoute({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth()
  const location = useLocation()

  if (loading) return <AuthSplash />
  if (!user) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />
  }
  return <>{children}</>
}

export default ProtectedRoute
