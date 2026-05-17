import { useCallback, useEffect, useState } from 'react'
import {
  createConversation,
  getConversation,
  listConversations,
  streamMessage,
  type Conversation,
  type Message,
} from '../api/chat'
import ChatInput from '../components/chat/ChatInput'
import ChatLayout from '../components/chat/ChatLayout'
import ConversationList from '../components/chat/ConversationList'
import MessageList from '../components/chat/MessageList'

let tempIdCounter = -1

function nextTempId(): number {
  tempIdCounter -= 1
  return tempIdCounter
}

function ChatPage() {
  const [conversations, setConversations] = useState<Conversation[]>([])
  const [listLoading, setListLoading] = useState(true)
  const [activeId, setActiveId] = useState<number | null>(null)
  const [messages, setMessages] = useState<Message[]>([])
  const [streamingText, setStreamingText] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const refreshConversations = useCallback(async () => {
    try {
      const list = await listConversations()
      setConversations(list)
    } catch {
      setError('加载对话列表失败')
    }
  }, [])

  useEffect(() => {
    let cancelled = false
    listConversations()
      .then((list) => {
        if (cancelled) return
        setConversations(list)
        setListLoading(false)
      })
      .catch(() => {
        if (cancelled) return
        setError('加载对话列表失败')
        setListLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  const loadConversation = useCallback(async (id: number) => {
    setActiveId(id)
    setMessages([])
    setError(null)
    try {
      const detail = await getConversation(id)
      setMessages(detail.messages)
    } catch {
      setError('加载对话失败')
    }
  }, [])

  const onNew = useCallback(async () => {
    setError(null)
    try {
      const conv = await createConversation()
      setConversations((prev) => [conv, ...prev])
      setActiveId(conv.id)
      setMessages([])
    } catch {
      setError('新建对话失败')
    }
  }, [])

  const onSend = useCallback(
    async (content: string) => {
      if (submitting) return
      setError(null)
      setSubmitting(true)

      let convId = activeId
      try {
        if (convId === null) {
          const conv = await createConversation()
          setConversations((prev) => [conv, ...prev])
          convId = conv.id
          setActiveId(conv.id)
        }
      } catch {
        setError('新建对话失败')
        setSubmitting(false)
        return
      }

      const optimisticUser: Message = {
        id: nextTempId(),
        role: 'user',
        content,
        created_at: new Date().toISOString(),
      }
      setMessages((prev) => [...prev, optimisticUser])
      setStreamingText('')

      let accumulated = ''
      let finalMessageId: number | null = null
      try {
        for await (const evt of streamMessage(convId!, content)) {
          if (evt.kind === 'delta') {
            accumulated += evt.text
            setStreamingText(accumulated)
          } else if (evt.kind === 'error') {
            setError(evt.detail)
            setStreamingText(null)
            // Roll back optimistic user message so user can resend
            setMessages((prev) => prev.filter((m) => m.id !== optimisticUser.id))
            setSubmitting(false)
            return
          } else if (evt.kind === 'done') {
            finalMessageId = evt.messageId
          }
        }
      } catch {
        setError('AI 服务暂时不可用')
        setStreamingText(null)
        setMessages((prev) => prev.filter((m) => m.id !== optimisticUser.id))
        setSubmitting(false)
        return
      }

      if (finalMessageId !== null && accumulated) {
        setMessages((prev) => [
          ...prev,
          {
            id: finalMessageId!,
            role: 'assistant',
            content: accumulated,
            created_at: new Date().toISOString(),
          },
        ])
      }
      setStreamingText(null)
      setSubmitting(false)

      // Refresh conversation list (title may have been derived from this first message)
      void refreshConversations()
    },
    [activeId, submitting, refreshConversations],
  )

  return (
    <ChatLayout
      sidebar={
        <ConversationList
          conversations={conversations}
          activeId={activeId}
          onSelect={loadConversation}
          onNew={onNew}
          loading={listLoading}
        />
      }
    >
      <MessageList
        messages={messages}
        streamingText={streamingText}
        emptyHint={activeId === null ? '选择左侧对话或点「+ 新对话」开始' : '开始对话吧'}
      />
      {error && (
        <div
          role="alert"
          className="border-t border-rose-200 bg-rose-50 px-6 py-2 text-center text-sm text-rose-700 dark:border-rose-900/40 dark:bg-rose-900/20 dark:text-rose-300"
        >
          {error}
        </div>
      )}
      <ChatInput onSend={onSend} disabled={submitting} />
    </ChatLayout>
  )
}

export default ChatPage
