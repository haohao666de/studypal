import type { Suggestion } from '../../data/study/suggestions'

function SuggestionCard({ suggestion }: { suggestion: Suggestion }) {
  return (
    <article className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 dark:border-slate-800 dark:bg-slate-800/40">
      <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
        {suggestion.title}
      </h3>
      <p className="mt-1 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
        {suggestion.description}
      </p>
      {suggestion.tags.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {suggestion.tags.map((tag) => (
            <span
              key={tag}
              className="inline-flex items-center rounded-full bg-violet-100 px-2 py-0.5 text-xs font-medium text-violet-700 dark:bg-violet-900/40 dark:text-violet-200"
            >
              {tag}
            </span>
          ))}
        </div>
      )}
    </article>
  )
}

export default SuggestionCard
