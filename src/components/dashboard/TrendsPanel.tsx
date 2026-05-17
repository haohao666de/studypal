import { useState } from 'react'
import { useTrends } from '../../hooks/useTrends'
import type { TrendPoint } from '../../data/study/trends'
import type { TrendRange } from '../../types/analytics'
import TrendChart from './TrendChart'

function apiPointsToChartPoints(points: { date: string; duration_seconds: number }[]): TrendPoint[] {
  return points.map((p) => ({
    date: p.date.slice(5), // 'YYYY-MM-DD' → 'MM-DD'
    minutes: Math.round(p.duration_seconds / 60),
  }))
}

function ChartSkeleton() {
  return (
    <div className="h-[220px] animate-pulse rounded-lg bg-slate-100 dark:bg-slate-800" />
  )
}

function ChartError({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="flex h-[220px] flex-col items-center justify-center gap-2 rounded-lg bg-slate-50 dark:bg-slate-800/50">
      <p className="text-sm text-rose-600 dark:text-rose-400">趋势数据加载失败</p>
      <button
        type="button"
        onClick={onRetry}
        className="rounded-md border border-slate-200 px-3 py-1 text-xs text-slate-600 hover:bg-white dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
      >
        重试
      </button>
    </div>
  )
}

function TrendsPanel() {
  const [view, setView] = useState<TrendRange>('week')
  const { data, loading, error, refetch } = useTrends(view)

  return (
    <section
      aria-label="学习趋势"
      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900"
    >
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            学习趋势
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            学习时长（分钟）
          </p>
        </div>
        <div
          role="tablist"
          aria-label="趋势视图切换"
          className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-xs font-medium dark:border-slate-700 dark:bg-slate-800"
        >
          {(['week', 'month'] as const).map((mode) => (
            <button
              key={mode}
              type="button"
              role="tab"
              aria-selected={view === mode}
              onClick={() => setView(mode)}
              className={`rounded-md px-3 py-1 transition-colors ${
                view === mode
                  ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-slate-100'
                  : 'text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              {mode === 'week' ? '周' : '月'}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-4">
        {error ? (
          <ChartError onRetry={refetch} />
        ) : loading || !data ? (
          <ChartSkeleton />
        ) : (
          <TrendChart points={apiPointsToChartPoints(data.points)} />
        )}
      </div>
    </section>
  )
}

export default TrendsPanel
