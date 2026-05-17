import { apiFetch } from './client'
import type { User } from '../auth/types'

export function getMe(): Promise<User> {
  return apiFetch<User>('/api/me')
}

export function patchMe(payload: { avatar_url?: string | null }): Promise<User> {
  return apiFetch<User>('/api/me', {
    method: 'PATCH',
    body: JSON.stringify(payload),
  })
}
