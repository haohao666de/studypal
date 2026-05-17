import { goals } from '../../data/study/goals'
import { useGoalToggle } from '../../hooks/useGoalToggle'
import GoalItem from './GoalItem'

function DailyGoalsPanel() {
  const { toggle, isCompleted, completionRate } = useGoalToggle(goals)
  const isEmpty = goals.length === 0

  return (
    <section
      aria-label="每日目标"
      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900"
    >
      <div className="flex items-baseline justify-between">
        <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
          每日目标
        </h2>
        {!isEmpty && (
          <span className="text-sm text-slate-500 dark:text-slate-400">
            {completionRate.done}/{completionRate.total} · {completionRate.percent}%
          </span>
        )}
      </div>

      {isEmpty ? (
        <p className="mt-6 text-center text-sm text-slate-500 dark:text-slate-400">
          今日无目标，添加一个开始学习
        </p>
      ) : (
        <ul className="mt-4 flex flex-col gap-1">
          {goals.map((goal) => (
            <li key={goal.id}>
              <GoalItem
                goal={goal}
                completed={isCompleted(goal.id)}
                onToggle={toggle}
              />
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

export default DailyGoalsPanel
