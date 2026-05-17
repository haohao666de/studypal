import { useRef, useState, type KeyboardEvent } from 'react'

type Props = {
  onSend: (content: string) => void | Promise<void>
  disabled?: boolean
  placeholder?: string
}

function ChatInput({ onSend, disabled, placeholder }: Props) {
  const [value, setValue] = useState('')
  const ref = useRef<HTMLTextAreaElement | null>(null)

  function autoResize() {
    const el = ref.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${Math.min(el.scrollHeight, 200)}px`
  }

  async function submit() {
    const trimmed = value.trim()
    if (!trimmed || disabled) return
    setValue('')
    if (ref.current) ref.current.style.height = 'auto'
    await onSend(trimmed)
  }

  function onKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      void submit()
    }
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        void submit()
      }}
      className="border-t border-slate-200 bg-white px-4 py-3 dark:border-slate-800 dark:bg-slate-900"
    >
      <div className="mx-auto flex max-w-3xl items-end gap-2">
        <textarea
          ref={ref}
          rows={1}
          value={value}
          disabled={disabled}
          onChange={(e) => {
            setValue(e.target.value)
            autoResize()
          }}
          onKeyDown={onKeyDown}
          placeholder={placeholder ?? '问点什么 (Enter 发送 / Shift+Enter 换行)'}
          className="flex-1 resize-none rounded-2xl border border-slate-300 bg-white px-4 py-2.5 text-sm shadow-sm outline-none transition-colors focus:border-violet-500 focus:ring-2 focus:ring-violet-200 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:border-violet-400 dark:focus:ring-violet-900/40"
        />
        <button
          type="submit"
          disabled={disabled || !value.trim()}
          className="inline-flex h-10 shrink-0 items-center justify-center rounded-full bg-violet-600 px-5 text-sm font-semibold text-white shadow-md transition-colors hover:bg-violet-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-violet-500 dark:hover:bg-violet-400 dark:focus-visible:ring-offset-slate-900"
        >
          发送
        </button>
      </div>
    </form>
  )
}

export default ChatInput
