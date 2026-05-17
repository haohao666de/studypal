import type { TokenPair } from './types'

const ACCESS_KEY = 'studypal.access_token'
const REFRESH_KEY = 'studypal.refresh_token'

export function getAccess(): string | null {
  try {
    return localStorage.getItem(ACCESS_KEY)
  } catch {
    return null
  }
}

export function setAccess(token: string): void {
  try {
    localStorage.setItem(ACCESS_KEY, token)
  } catch {
    // localStorage unavailable — best-effort only
  }
}

export function getRefresh(): string | null {
  try {
    return localStorage.getItem(REFRESH_KEY)
  } catch {
    return null
  }
}

export function setRefresh(token: string): void {
  try {
    localStorage.setItem(REFRESH_KEY, token)
  } catch {
    // ignore
  }
}

export function setTokens(pair: Pick<TokenPair, 'access_token' | 'refresh_token'>): void {
  setAccess(pair.access_token)
  setRefresh(pair.refresh_token)
}

export function clearTokens(): void {
  try {
    localStorage.removeItem(ACCESS_KEY)
    localStorage.removeItem(REFRESH_KEY)
  } catch {
    // ignore
  }
}

export const TOKEN_KEYS = { ACCESS_KEY, REFRESH_KEY } as const
