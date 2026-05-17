export type StatCard = {
  id: string
  label: string
  value: number | null
  unit: string
  trend: number | null
}

export type StatsResponse = {
  cards: StatCard[]
}

export type TrendRange = 'week' | 'month'

export type TrendPoint = {
  date: string
  duration_seconds: number
}

export type TrendsResponse = {
  range: TrendRange
  points: TrendPoint[]
}

export type CalendarDay = {
  date: string
  duration_seconds: number
  intensity: 0 | 1 | 2 | 3 | 4
}

export type CalendarResponse = {
  start_date: string
  end_date: string
  days: CalendarDay[]
}

export type AchievementProgress = {
  current: number
  target: number
}

export type AchievementItem = {
  id: string
  title: string
  description: string
  icon: string
  unlocked: boolean
  unlocked_at: string | null
  progress: AchievementProgress
}

export type AchievementsResponse = {
  items: AchievementItem[]
}
