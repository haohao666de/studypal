import type { Conversation } from '../../api/chat'
import ConversationItem from './ConversationItem'

type Props = {
  conversations: Conversation[]
  activeId: number | null
  onSelect: (id: number) => void
  onNew: () => void
  loading?: boolean
}

function ConversationList({ conversations, activeId, onSelect, onNew, loading }: Props) {
  return (
    <aside className="flex h-full w-64 shrink-0 flex-col border-r border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
      <div className="border-b border-slate-200 p-3 dark:border-slate-800">
        <button
          type="button"
          onClick={onNew}
          className="inline-flex w-full items-center justify-center gap-1 rounded-lg border border-dashed border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 transition-colors hover:border-violet-500 hover:text-violet-700 dark:border-slate-700 dark:text-slate-200 dark:hover:border-violet-400 dark:hover:text-violet-300"
        >
          + 新对话
        </button>
      </div>
      <div className="flex-1 overflow-y-auto p-2">
        {loading ? (
          <p className="px-3 py-4 text-center text-xs text-slate-400">加载中…</p>
        ) : conversations.length === 0 ? (
          <p className="px-3 py-4 text-center text-xs text-slate-400">还没有对话</p>
        ) : (
          <div className="flex flex-col gap-0.5">
            {conversations.map((c) => (
              <ConversationItem
                key={c.id}
                conversation={c}
                active={c.id === activeId}
                onClick={() => onSelect(c.id)}
              />
            ))}
          </div>
        )}
      </div>
    </aside>
  )
}

export default ConversationList
