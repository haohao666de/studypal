import type { Conversation } from '../../api/chat'

type Props = {
  conversation: Conversation
  active: boolean
  onClick: () => void
}

function ConversationItem({ conversation, active, onClick }: Props) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`w-full truncate rounded-lg px-3 py-2 text-left text-sm transition-colors ${
        active
          ? 'bg-violet-100 font-medium text-violet-800 dark:bg-violet-900/40 dark:text-violet-100'
          : 'text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
      }`}
      title={conversation.title}
    >
      {conversation.title}
    </button>
  )
}

export default ConversationItem
