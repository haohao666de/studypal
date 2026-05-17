import { fetchTrends } from '../api/analytics'
import type { TrendRange, TrendsResponse } from '../types/analytics'
import { useFetchResource } from './useFetchResource'

export function useTrends(range: TrendRange) {
  return useFetchResource<TrendsResponse, TrendRange>(
    (r, signal) => fetchTrends(r, signal),
    range,
  )
}
