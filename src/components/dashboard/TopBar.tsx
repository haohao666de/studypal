import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../auth/useAuth'
import DarkModeToggle from '../DarkModeToggle'
import UserAvatar from './UserAvatar'

function emailLocalPart(email: string): string {
  const at = email.indexOf('@')
  return at > 0 ? email.slice(0, at) : email
}

function TopBar() {
  const { user, loading, logout } = useAuth()
  const navigate = useNavigate()

  async function onLogout() {
    await logout()
    navigate('/login', { replace: true })
  }

  return (
    <header className="flex items-center justify-between gap-4 border-b border-slate-200 bg-white/70 px-6 py-4 backdrop-blur dark:border-slate-800 dark:bg-slate-900/70">
      <div className="min-w-0 flex-1">
        {loading || !user ? (
          <>
            <div className="h-5 w-32 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
            <div className="mt-2 h-3 w-48 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
          </>
        ) : (
          <>
            <h1 className="truncate text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
              {emailLocalPart(user.email)}
            </h1>
            <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
              今天也是认真学习的一天
            </p>
          </>
        )}
      </div>
      <div className="flex shrink-0 items-center gap-3">
        <DarkModeToggle />
        {loading || !user ? (
          <div className="h-9 w-9 animate-pulse rounded-full bg-slate-200 dark:bg-slate-800" />
        ) : (
          <UserAvatar user={user} size={36} />
        )}
        <button
          type="button"
          onClick={onLogout}
          disabled={loading || !user}
          className="hidden rounded-full border border-slate-300 px-4 py-1.5 text-sm font-medium text-slate-700 transition-colors hover:border-violet-500 hover:text-violet-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:text-slate-200 dark:hover:border-violet-400 dark:hover:text-violet-300 sm:inline-flex"
        >
          登出
        </button>
      </div>
    </header>
  )
}

export default TopBar
