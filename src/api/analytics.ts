import { apiFetch } from './client'
import type {
  AchievementsResponse,
  CalendarResponse,
  StatsResponse,
  TrendRange,
  TrendsResponse,
} from '../types/analytics'

export function fetchStats(signal?: AbortSignal): Promise<StatsResponse> {
  return apiFetch<StatsResponse>('/api/analytics/stats', { signal })
}

export function fetchTrends(range: TrendRange, signal?: AbortSignal): Promise<TrendsResponse> {
  return apiFetch<TrendsResponse>(`/api/analytics/trends?range=${range}`, { signal })
}

export function fetchCalendar(signal?: AbortSignal): Promise<CalendarResponse> {
  return apiFetch<CalendarResponse>('/api/analytics/calendar', { signal })
}

export function fetchAchievements(signal?: AbortSignal): Promise<AchievementsResponse> {
  return apiFetch<AchievementsResponse>('/api/analytics/achievements', { signal })
}
