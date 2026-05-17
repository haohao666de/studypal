import { suggestions } from '../../data/study/suggestions'
import SuggestionCard from './SuggestionCard'

function AISuggestionsPanel() {
  const isEmpty = suggestions.length === 0

  return (
    <section
      aria-label="AI 建议学习"
      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900"
    >
      <div className="flex items-baseline justify-between">
        <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
          AI 建议
        </h2>
        <span className="text-xs text-slate-400 dark:text-slate-500">基于学习记录</span>
      </div>

      {isEmpty ? (
        <p className="mt-6 text-center text-sm text-slate-500 dark:text-slate-400">
          暂无建议
        </p>
      ) : (
        <div className="mt-4 flex flex-col gap-3">
          {suggestions.map((s) => (
            <SuggestionCard key={s.id} suggestion={s} />
          ))}
        </div>
      )}
    </section>
  )
}

export default AISuggestionsPanel
