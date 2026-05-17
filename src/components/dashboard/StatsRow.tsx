import { stats as mockStats } from '../../data/study/stats'
import type { StatCard as MockStatCard } from '../../data/study/stats'
import { useAnalyticsStats } from '../../hooks/useAnalyticsStats'
import type { StatCard as ApiStatCard } from '../../types/analytics'
import StatsCard from './StatsCard'

function apiToMock(card: ApiStatCard): MockStatCard {
  return {
    id: card.id,
    label: card.label,
    value: card.value,
    unit: card.unit,
    delta: card.trend,
  }
}

function Skeleton() {
  return (
    <section aria-label="学习数据统计" className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      {Array.from({ length: 4 }).map((_, i) => (
        <div
          key={i}
          className="h-28 animate-pulse rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
        />
      ))}
    </section>
  )
}

function StatsRow() {
  const { data, loading, error } = useAnalyticsStats()

  if (loading && !data && !error) return <Skeleton />

  const usingFallback = error !== null
  const cards: MockStatCard[] = usingFallback
    ? mockStats
    : data
      ? data.cards.map(apiToMock)
      : mockStats

  return (
    <div className="flex flex-col gap-2">
      {usingFallback && (
        <p className="text-xs text-amber-600 dark:text-amber-400">
          使用离线数据
        </p>
      )}
      <section aria-label="学习数据统计" className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {cards.map((card) => (
          <StatsCard key={card.id} card={card} />
        ))}
      </section>
    </div>
  )
}

export default StatsRow
