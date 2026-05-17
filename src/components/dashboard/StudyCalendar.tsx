import { useStudyCalendar } from '../../hooks/useStudyCalendar'
import type { CalendarDay } from '../../types/analytics'

const INTENSITY_CLASSES: Record<number, string> = {
  0: 'bg-slate-200 dark:bg-slate-800',
  1: 'bg-emerald-200 dark:bg-emerald-900',
  2: 'bg-emerald-400 dark:bg-emerald-700',
  3: 'bg-emerald-500 dark:bg-emerald-500',
  4: 'bg-emerald-700 dark:bg-emerald-300',
}

const LEGEND_LEVELS: Array<0 | 1 | 2 | 3 | 4> = [0, 1, 2, 3, 4]

function formatDuration(seconds: number): string {
  if (seconds <= 0) return '无记录'
  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  if (hours > 0 && minutes > 0) return `${hours}h ${minutes}min`
  if (hours > 0) return `${hours}h`
  return `${minutes}min`
}

function CellGrid({ days }: { days: CalendarDay[] }) {
  return (
    <div className="grid grid-cols-7 gap-1" role="grid" aria-label="84 天学习强度热力图">
      {days.map((day) => {
        const cls = INTENSITY_CLASSES[day.intensity] ?? INTENSITY_CLASSES[0]
        return (
          <div
            key={day.date}
            role="gridcell"
            className={`h-3.5 w-3.5 rounded-sm sm:h-4 sm:w-4 ${cls}`}
            title={`${day.date} · ${formatDuration(day.duration_seconds)}`}
          />
        )
      })}
    </div>
  )
}

function SkeletonGrid() {
  return (
    <div className="grid grid-cols-7 gap-1">
      {Array.from({ length: 84 }).map((_, i) => (
        <div
          key={i}
          className="h-3.5 w-3.5 animate-pulse rounded-sm bg-slate-200 dark:bg-slate-800 sm:h-4 sm:w-4"
        />
      ))}
    </div>
  )
}

function StudyCalendar() {
  const { data, loading, error, refetch } = useStudyCalendar()

  return (
    <section
      aria-label="学习日历"
      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900"
    >
      <div className="flex items-baseline justify-between">
        <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
          学习日历
        </h2>
        <span className="text-xs text-slate-400 dark:text-slate-500">最近 12 周</span>
      </div>

      <div className="mt-4">
        {error ? (
          <div className="flex flex-col items-start gap-2 py-4">
            <p className="text-sm text-rose-600 dark:text-rose-400">日历加载失败</p>
            <button
              type="button"
              onClick={refetch}
              className="text-xs text-violet-600 hover:underline dark:text-violet-300"
            >
              重试
            </button>
          </div>
        ) : loading || !data ? (
          <SkeletonGrid />
        ) : (
          <CellGrid days={data.days} />
        )}
      </div>

      <div className="mt-4 flex items-center justify-end gap-2 text-xs text-slate-500 dark:text-slate-400">
        <span>少</span>
        {LEGEND_LEVELS.map((lv) => (
          <span
            key={lv}
            className={`h-3 w-3 rounded-sm ${INTENSITY_CLASSES[lv]}`}
            aria-hidden="true"
          />
        ))}
        <span>多</span>
      </div>
    </section>
  )
}

export default StudyCalendar
