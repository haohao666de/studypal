import { useAchievements } from '../../hooks/useAchievements'
import type { AchievementItem } from '../../types/analytics'

type IconProps = { className?: string }

function SparklesIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M12 3v4M12 17v4M3 12h4M17 12h4M5.6 5.6l2.8 2.8M15.6 15.6l2.8 2.8M5.6 18.4l2.8-2.8M15.6 8.4l2.8-2.8" />
    </svg>
  )
}

function FlameIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M8 14a4 4 0 0 0 8 0c0-3-2-4-2-7 0-1.5-1-3-3-3-1 4-5 4-5 10a6 6 0 0 0 6 6" />
    </svg>
  )
}

function ClockIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </svg>
  )
}

function TrophyIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M8 4h8v5a4 4 0 0 1-8 0z" />
      <path d="M5 5v2a3 3 0 0 0 3 3M19 5v2a3 3 0 0 1-3 3M10 14h4l-1 4h-2z" />
      <path d="M9 20h6" />
    </svg>
  )
}

function TargetIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <circle cx="12" cy="12" r="5" />
      <circle cx="12" cy="12" r="1.5" fill="currentColor" />
    </svg>
  )
}

function AchievementIcon({ name, className }: { name: string; className?: string }) {
  switch (name) {
    case 'sparkles':
      return <SparklesIcon className={className} />
    case 'flame':
      return <FlameIcon className={className} />
    case 'clock':
      return <ClockIcon className={className} />
    case 'trophy':
      return <TrophyIcon className={className} />
    case 'target':
    default:
      return <TargetIcon className={className} />
  }
}

function formatUnlockedDate(iso: string | null): string {
  if (!iso) return ''
  return iso.slice(0, 10)
}

function sortItems(items: AchievementItem[]): AchievementItem[] {
  // unlocked first; within group preserve API order.
  return [...items].sort((a, b) => {
    if (a.unlocked === b.unlocked) return 0
    return a.unlocked ? -1 : 1
  })
}

function Card({ item }: { item: AchievementItem }) {
  const pct = item.progress.target > 0
    ? Math.min(100, Math.round((item.progress.current / item.progress.target) * 100))
    : 0

  if (item.unlocked) {
    return (
      <div className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50/60 p-3 dark:border-emerald-700/60 dark:bg-emerald-900/20">
        <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-100 text-emerald-600 dark:bg-emerald-900/60 dark:text-emerald-300">
          <AchievementIcon name={item.icon} className="h-5 w-5" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
            {item.title}
          </p>
          <p className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">
            {item.description}
          </p>
          <p className="mt-1 text-xs text-emerald-600 dark:text-emerald-300">
            已解锁 · {formatUnlockedDate(item.unlocked_at)}
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-900">
      <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-500">
        <AchievementIcon name={item.icon} className="h-5 w-5" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-slate-700 dark:text-slate-300">
          {item.title}
        </p>
        <p className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">
          {item.description}
        </p>
        <div className="mt-2 flex items-center gap-2">
          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
            <div
              className="h-full rounded-full bg-violet-500 dark:bg-violet-400"
              style={{ width: `${pct}%` }}
              aria-hidden="true"
            />
          </div>
          <span className="text-[10px] tabular-nums text-slate-500 dark:text-slate-400">
            {item.progress.current}/{item.progress.target}
          </span>
        </div>
      </div>
    </div>
  )
}

function SkeletonList() {
  return (
    <div className="mt-4 flex flex-col gap-3">
      {Array.from({ length: 3 }).map((_, i) => (
        <div
          key={i}
          className="h-16 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800"
        />
      ))}
    </div>
  )
}

function AchievementsPanel() {
  const { data, loading, error, refetch } = useAchievements()

  return (
    <section
      aria-label="成就系统"
      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900"
    >
      <div className="flex items-baseline justify-between">
        <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
          成就
        </h2>
        {data && data.items.length > 0 && (
          <span className="text-xs text-slate-400 dark:text-slate-500">
            {data.items.filter((i) => i.unlocked).length}/{data.items.length}
          </span>
        )}
      </div>

      {error ? (
        <div className="mt-6 flex flex-col items-start gap-2">
          <p className="text-sm text-rose-600 dark:text-rose-400">成就加载失败</p>
          <button
            type="button"
            onClick={refetch}
            className="text-xs text-violet-600 hover:underline dark:text-violet-300"
          >
            重试
          </button>
        </div>
      ) : loading || !data ? (
        <SkeletonList />
      ) : data.items.length === 0 ? (
        <p className="mt-6 text-center text-sm text-slate-500 dark:text-slate-400">
          即将开放更多成就
        </p>
      ) : (
        <div className="mt-4 flex flex-col gap-3">
          {sortItems(data.items).map((item) => (
            <Card key={item.id} item={item} />
          ))}
        </div>
      )}
    </section>
  )
}

export default AchievementsPanel
