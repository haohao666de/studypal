import type { Goal } from '../../data/study/goals'
import { CheckIcon } from './icons'

type Props = {
  goal: Goal
  completed: boolean
  onToggle: (id: string) => void
}

function GoalItem({ goal, completed, onToggle }: Props) {
  return (
    <button
      type="button"
      onClick={() => onToggle(goal.id)}
      aria-pressed={completed}
      className="flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/60"
    >
      <span
        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors ${
          completed
            ? 'border-violet-500 bg-violet-500 text-white dark:border-violet-400 dark:bg-violet-400'
            : 'border-slate-300 bg-white dark:border-slate-600 dark:bg-slate-900'
        }`}
      >
        {completed && <CheckIcon className="h-3.5 w-3.5" />}
      </span>
      <span
        className={`text-sm transition-colors ${
          completed
            ? 'text-slate-400 line-through dark:text-slate-500'
            : 'text-slate-700 dark:text-slate-200'
        }`}
      >
        {goal.title}
      </span>
    </button>
  )
}

export default GoalItem
