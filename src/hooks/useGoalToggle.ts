import { useCallback, useMemo, useState } from 'react'
import type { Goal } from '../data/study/goals'

type UseGoalToggle = {
  toggle: (id: string) => void
  isCompleted: (id: string) => boolean
  completionRate: { done: number; total: number; percent: number }
}

export function useGoalToggle(initialGoals: Goal[]): UseGoalToggle {
  const initialCompleted = useMemo(
    () => new Set(initialGoals.filter((g) => g.completed).map((g) => g.id)),
    [initialGoals],
  )
  const [completedIds, setCompletedIds] = useState<Set<string>>(initialCompleted)

  const toggle = useCallback((id: string) => {
    setCompletedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }, [])

  const isCompleted = useCallback((id: string) => completedIds.has(id), [completedIds])

  const completionRate = useMemo(() => {
    const total = initialGoals.length
    const done = completedIds.size
    const percent = total === 0 ? 0 : Math.round((done / total) * 100)
    return { done, total, percent }
  }, [initialGoals.length, completedIds])

  return { toggle, isCompleted, completionRate }
}
