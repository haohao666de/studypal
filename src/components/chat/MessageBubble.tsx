import type { Message } from '../../api/chat'
import MarkdownContent from './MarkdownContent'

type Props = {
  message: Pick<Message, 'role' | 'content'>
  streaming?: boolean
}

function MessageBubble({ message, streaming }: Props) {
  const isUser = message.role === 'user'
  const wrap = isUser ? 'justify-end' : 'justify-start'
  const bubble = isUser
    ? 'bg-violet-600 text-white shadow-violet-500/20 dark:bg-violet-500'
    : 'bg-white text-slate-800 ring-1 ring-slate-200 dark:bg-slate-800 dark:text-slate-100 dark:ring-slate-700'

  return (
    <div className={`flex ${wrap}`}>
      <div
        className={`max-w-[85%] rounded-2xl px-4 py-2.5 shadow-sm ${bubble}`}
        aria-live={streaming ? 'polite' : undefined}
      >
        {isUser ? (
          <p className="whitespace-pre-wrap text-sm leading-relaxed">{message.content}</p>
        ) : (
          <>
            <MarkdownContent text={message.content || ''} />
            {streaming && (
              <span
                aria-hidden="true"
                className="ml-0.5 inline-block h-3 w-1.5 animate-pulse bg-violet-500 dark:bg-violet-300"
              />
            )}
          </>
        )}
      </div>
    </div>
  )
}

export default MessageBubble
