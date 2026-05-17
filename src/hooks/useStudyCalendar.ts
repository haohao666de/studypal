import { fetchCalendar } from '../api/analytics'
import type { CalendarResponse } from '../types/analytics'
import { useFetchResource } from './useFetchResource'

export function useStudyCalendar() {
  return useFetchResource<CalendarResponse, null>(
    (_, signal) => fetchCalendar(signal),
    null,
  )
}
