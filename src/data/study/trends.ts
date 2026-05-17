export type TrendPoint = {
  date: string
  minutes: number | null
}

export const weekly: TrendPoint[] = [
  { date: '05-11', minutes: 90 },
  { date: '05-12', minutes: 60 },
  { date: '05-13', minutes: null },
  { date: '05-14', minutes: 120 },
  { date: '05-15', minutes: 75 },
  { date: '05-16', minutes: 150 },
  { date: '05-17', minutes: 100 },
]

export const monthly: TrendPoint[] = Array.from({ length: 30 }, (_, i) => {
  const day = String(i + 1).padStart(2, '0')
  const date = `04-${day}`
  if (i === 5 || i === 17) return { date, minutes: null }
  const base = 40 + Math.round(Math.sin(i / 2) * 30 + (i % 5) * 12)
  return { date, minutes: Math.max(0, base) }
})
