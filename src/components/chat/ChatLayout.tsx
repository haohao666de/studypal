import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../auth/useAuth'

type Props = {
  sidebar: React.ReactNode
  children: React.ReactNode
}

function ChatLayout({ sidebar, children }: Props) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  async function onLogout() {
    await logout()
    navigate('/login', { replace: true })
  }

  return (
    <div className="flex h-svh flex-col bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <header className="flex items-center justify-between border-b border-slate-200 bg-white/70 px-6 py-3 backdrop-blur dark:border-slate-800 dark:bg-slate-900/70">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="text-sm font-medium text-slate-500 hover:text-violet-600 dark:text-slate-400 dark:hover:text-violet-300"
          >
            ← Dashboard
          </button>
          <span className="text-base font-semibold tracking-tight">AI 助手</span>
        </div>
        <div className="flex items-center gap-3 text-sm">
          {user && (
            <span className="hidden text-slate-500 dark:text-slate-400 sm:inline">
              {user.email}
            </span>
          )}
          <button
            type="button"
            onClick={onLogout}
            className="rounded-full border border-slate-300 px-3 py-1 text-xs font-medium text-slate-700 transition-colors hover:border-violet-500 hover:text-violet-600 dark:border-slate-700 dark:text-slate-200 dark:hover:border-violet-400 dark:hover:text-violet-300"
          >
            登出
          </button>
        </div>
      </header>
      <div className="flex min-h-0 flex-1 overflow-hidden">
        {sidebar}
        <main className="flex min-w-0 flex-1 flex-col">{children}</main>
      </div>
    </div>
  )
}

export default ChatLayout
