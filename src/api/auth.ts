import { apiFetch } from './client'
import type { TokenPair } from '../auth/types'

export function register(email: string, password: string): Promise<TokenPair> {
  return apiFetch<TokenPair>(
    '/api/auth/register',
    {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    },
    { skipAuth: true },
  )
}

export function login(email: string, password: string): Promise<TokenPair> {
  return apiFetch<TokenPair>(
    '/api/auth/login',
    {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    },
    { skipAuth: true },
  )
}

export function logout(refresh: string): Promise<void> {
  return apiFetch<void>('/api/auth/logout', {
    method: 'POST',
    body: JSON.stringify({ refresh_token: refresh }),
  })
}
