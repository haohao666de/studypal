import { fetchAchievements } from '../api/analytics'
import type { AchievementsResponse } from '../types/analytics'
import { useFetchResource } from './useFetchResource'

export function useAchievements() {
  return useFetchResource<AchievementsResponse, null>(
    (_, signal) => fetchAchievements(signal),
    null,
  )
}
