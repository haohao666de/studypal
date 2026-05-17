export type StatCard = {
  id: string
  label: string
  value: number | null
  unit: string
  delta: number | null
}

export const stats: StatCard[] = [
  { id: 'total-hours', label: '总学习时长', value: 128, unit: '小时', delta: 12 },
  { id: 'streak', label: '连续打卡', value: 14, unit: '天', delta: 3 },
  { id: 'weekly-done', label: '本周完成', value: 9, unit: '项', delta: -2 },
  { id: 'pending', label: '待办数量', value: null, unit: '项', delta: null },
]
