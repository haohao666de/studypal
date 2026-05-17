import { fetchStats } from '../api/analytics'
import type { StatsResponse } from '../types/analytics'
import { useFetchResource } from './useFetchResource'

export function useAnalyticsStats() {
  return useFetchResource<StatsResponse, null>(
    (_, signal) => fetchStats(signal),
    null,
  )
}
