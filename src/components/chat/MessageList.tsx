import { useEffect } from 'react'
import type { Message } from '../../api/chat'
import { useAutoScroll } from '../../hooks/useAutoScroll'
import MessageBubble from './MessageBubble'

type Props = {
  messages: Message[]
  streamingText: string | null
  emptyHint?: string
}

function MessageList({ messages, streamingText, emptyHint }: Props) {
  const { containerRef, stickToBottom, scrollToBottom } = useAutoScroll<HTMLDivElement>()

  useEffect(() => {
    if (stickToBottom) scrollToBottom('auto')
  }, [messages.length, streamingText, stickToBottom, scrollToBottom])

  const isEmpty = messages.length === 0 && streamingText === null

  return (
    <div
      ref={containerRef}
      className="flex-1 overflow-y-auto px-6 py-6"
    >
      {isEmpty ? (
        <div className="flex h-full items-center justify-center text-sm text-slate-500 dark:text-slate-400">
          {emptyHint ?? '开始对话吧'}
        </div>
      ) : (
        <div className="mx-auto flex max-w-3xl flex-col gap-4">
          {messages.map((m) => (
            <MessageBubble key={m.id} message={m} />
          ))}
          {streamingText !== null && (
            <MessageBubble
              message={{ role: 'assistant', content: streamingText }}
              streaming
            />
          )}
        </div>
      )}
    </div>
  )
}

export default MessageList
