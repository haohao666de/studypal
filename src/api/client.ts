import { clearTokens, getAccess, getRefresh, setTokens } from '../auth/storage'

const BASE = (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/$/, '')

export const LOGOUT_EVENT = 'studypal:logout'

export class ApiError extends Error {
  status: number
  detail: unknown
  constructor(status: number, detail: unknown, message?: string) {
    super(message ?? `API error ${status}`)
    this.name = 'ApiError'
    this.status = status
    this.detail = detail
  }
}

export class AuthError extends ApiError {
  constructor(detail: unknown = 'Not authenticated') {
    super(401, detail, 'AuthError')
    this.name = 'AuthError'
  }
}

type ApiFetchOptions = {
  // Skip Authorization header injection and 401-retry. Used by token endpoints
  // (login / register / refresh) to avoid recursion.
  skipAuth?: boolean
}

let refreshInFlight: Promise<boolean> | null = null

async function performRefresh(): Promise<boolean> {
  const refresh = getRefresh()
  if (!refresh) return false
  try {
    const res = await fetch(`${BASE}/api/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh_token: refresh }),
    })
    if (!res.ok) return false
    const pair = await res.json()
    setTokens(pair)
    return true
  } catch {
    return false
  }
}

function refreshOnce(): Promise<boolean> {
  if (refreshInFlight) return refreshInFlight
  refreshInFlight = performRefresh().finally(() => {
    refreshInFlight = null
  })
  return refreshInFlight
}

function emitLogout(): void {
  clearTokens()
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(LOGOUT_EVENT))
  }
}

async function parseJson(res: Response): Promise<unknown> {
  if (res.status === 204) return null
  const text = await res.text()
  if (!text) return null
  try {
    return JSON.parse(text)
  } catch {
    return text
  }
}

async function rawFetch(path: string, init: RequestInit, withAuth: boolean): Promise<Response> {
  const headers = new Headers(init.headers || {})
  if (!headers.has('Content-Type') && init.body) {
    headers.set('Content-Type', 'application/json')
  }
  if (withAuth) {
    const access = getAccess()
    if (access) headers.set('Authorization', `Bearer ${access}`)
  }
  return fetch(`${BASE}${path}`, { ...init, headers })
}

export async function apiFetch<T = unknown>(
  path: string,
  init: RequestInit = {},
  opts: ApiFetchOptions = {},
): Promise<T> {
  const useAuth = !opts.skipAuth

  let res = await rawFetch(path, init, useAuth)

  if (res.status === 401 && useAuth) {
    const refreshed = await refreshOnce()
    if (refreshed) {
      res = await rawFetch(path, init, true)
      if (res.status === 401) {
        emitLogout()
        throw new AuthError(await parseJson(res))
      }
    } else {
      emitLogout()
      throw new AuthError(await parseJson(res))
    }
  }

  if (!res.ok) {
    throw new ApiError(res.status, await parseJson(res))
  }

  return (await parseJson(res)) as T
}
