import type { StatCard as StatCardType } from '../../data/study/stats'
import { TrendDownIcon, TrendUpIcon } from './icons'

function StatsCard({ card }: { card: StatCardType }) {
  const hasValue = card.value !== null && card.value !== undefined
  const showDelta = hasValue && card.delta !== null && card.delta !== undefined
  const isPositive = (card.delta ?? 0) > 0
  const isNegative = (card.delta ?? 0) < 0

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
        {card.label}
      </p>
      <div className="mt-2 flex items-baseline gap-2">
        <span className="text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
          {hasValue ? card.value : '—'}
        </span>
        <span className="text-sm text-slate-500 dark:text-slate-400">
          {card.unit}
        </span>
      </div>
      {showDelta && (
        <div
          className={`mt-3 inline-flex items-center gap-1 text-xs font-medium ${
            isPositive
              ? 'text-emerald-600 dark:text-emerald-400'
              : isNegative
                ? 'text-rose-600 dark:text-rose-400'
                : 'text-slate-500 dark:text-slate-400'
          }`}
        >
          {isPositive ? (
            <TrendUpIcon className="h-3.5 w-3.5" />
          ) : isNegative ? (
            <TrendDownIcon className="h-3.5 w-3.5" />
          ) : null}
          <span>
            {isPositive ? '+' : ''}
            {card.delta}
          </span>
        </div>
      )}
    </div>
  )
}

export default StatsCard
