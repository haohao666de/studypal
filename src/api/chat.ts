import { getAccess, getRefresh, setTokens, clearTokens } from '../auth/storage'
import { apiFetch, LOGOUT_EVENT } from './client'

const BASE = (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/$/, '')

export type Conversation = {
  id: number
  title: string
  created_at: string
  updated_at: string
}

export type Message = {
  id: number
  role: 'user' | 'assistant'
  content: string
  created_at: string
}

export type ConversationDetail = Conversation & { messages: Message[] }

export type StreamEvent =
  | { kind: 'delta'; text: string }
  | { kind: 'done'; messageId: number }
  | { kind: 'error'; detail: string }

export function createConversation(title?: string): Promise<Conversation> {
  return apiFetch<Conversation>('/api/chat/conversations', {
    method: 'POST',
    body: JSON.stringify(title ? { title } : {}),
  })
}

export function listConversations(): Promise<Conversation[]> {
  return apiFetch<Conversation[]>('/api/chat/conversations')
}

export function getConversation(id: number): Promise<ConversationDetail> {
  return apiFetch<ConversationDetail>(`/api/chat/conversations/${id}`)
}

async function refreshOnce(): Promise<boolean> {
  const refresh = getRefresh()
  if (!refresh) return false
  try {
    const res = await fetch(`${BASE}/api/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh_token: refresh }),
    })
    if (!res.ok) return false
    const pair = await res.json()
    setTokens(pair)
    return true
  } catch {
    return false
  }
}

async function openMessageStream(conversationId: number, body: object): Promise<Response> {
  const url = `${BASE}/api/chat/conversations/${conversationId}/messages`

  const send = async (token: string | null): Promise<Response> => {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' }
    if (token) headers.Authorization = `Bearer ${token}`
    return fetch(url, {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
    })
  }

  let res = await send(getAccess())
  if (res.status === 401) {
    const refreshed = await refreshOnce()
    if (!refreshed) {
      clearTokens()
      window.dispatchEvent(new Event(LOGOUT_EVENT))
      throw new Error('Unauthorized')
    }
    res = await send(getAccess())
    if (res.status === 401) {
      clearTokens()
      window.dispatchEvent(new Event(LOGOUT_EVENT))
      throw new Error('Unauthorized')
    }
  }
  return res
}

export async function* streamMessage(
  conversationId: number,
  content: string,
  contextHint?: string,
): AsyncGenerator<StreamEvent> {
  const res = await openMessageStream(conversationId, {
    content,
    ...(contextHint ? { context_hint: contextHint } : {}),
  })

  if (!res.ok || !res.body) {
    let detail = 'AI 服务暂时不可用'
    try {
      const data = await res.json()
      if (typeof data?.detail === 'string') detail = data.detail
    } catch {
      // ignore
    }
    yield { kind: 'error', detail }
    return
  }

  const reader = res.body.pipeThrough(new TextDecoderStream()).getReader()
  let buffer = ''

  try {
    while (true) {
      const { done, value } = await reader.read()
      if (value) buffer += value
      // Process complete SSE frames (separated by blank line).
      let sep = buffer.indexOf('\n\n')
      while (sep !== -1) {
        const frame = buffer.slice(0, sep)
        buffer = buffer.slice(sep + 2)
        sep = buffer.indexOf('\n\n')
        const line = frame.split('\n').find((l) => l.startsWith('data:'))
        if (!line) continue
        const payload = line.slice(5).trim()
        if (!payload) continue
        try {
          const obj = JSON.parse(payload) as Record<string, unknown>
          if (typeof obj.error === 'string') {
            yield { kind: 'error', detail: obj.error }
          } else if (obj.done === true && typeof obj.message_id === 'number') {
            yield { kind: 'done', messageId: obj.message_id }
          } else if (typeof obj.delta === 'string') {
            yield { kind: 'delta', text: obj.delta }
          }
        } catch {
          // skip non-JSON frame
        }
      }
      if (done) break
    }
  } finally {
    try {
      reader.releaseLock()
    } catch {
      // ignore
    }
  }
}
