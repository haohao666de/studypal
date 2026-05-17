import { useNavigate } from 'react-router-dom'
import { navigation } from '../../data/study/navigation'
import { useAuth } from '../../auth/useAuth'
import SidebarNavItem from './SidebarNavItem'
import UserAvatar from './UserAvatar'

function emailLocalPart(email: string): string {
  const at = email.indexOf('@')
  return at > 0 ? email.slice(0, at) : email
}

function Sidebar() {
  const items = navigation
  const { user, loading, logout } = useAuth()
  const navigate = useNavigate()

  async function onLogout() {
    await logout()
    navigate('/login', { replace: true })
  }

  return (
    <aside
      aria-label="主导航"
      className="border-b border-slate-200 bg-white px-4 py-4 dark:border-slate-800 dark:bg-slate-900 lg:fixed lg:inset-y-0 lg:left-0 lg:flex lg:w-64 lg:flex-col lg:border-b-0 lg:border-r lg:px-4 lg:py-6"
    >
      <div className="flex items-center gap-2 lg:mb-8">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-violet-500 to-indigo-500 text-sm font-bold text-white">
          S
        </div>
        <span className="text-base font-semibold tracking-tight text-slate-900 dark:text-slate-100">
          StudyPal
        </span>
      </div>

      {items.length === 0 ? (
        <p className="hidden text-sm text-slate-500 dark:text-slate-400 lg:block">
          无菜单项
        </p>
      ) : (
        <nav className="hidden flex-col gap-1 lg:flex">
          {items.map((item) => (
            <SidebarNavItem key={item.id} item={item} />
          ))}
        </nav>
      )}

      <div className="mt-6 hidden border-t border-slate-200 pt-4 dark:border-slate-800 lg:mt-auto lg:block">
        {loading || !user ? (
          <div className="flex items-center gap-3">
            <div className="h-8 w-8 animate-pulse rounded-full bg-slate-200 dark:bg-slate-800" />
            <div className="h-4 w-24 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
          </div>
        ) : (
          <>
            <div className="flex items-center gap-3">
              <UserAvatar user={user} size={32} />
              <span
                className="truncate text-sm font-medium text-slate-700 dark:text-slate-200"
                title={user.email}
              >
                {emailLocalPart(user.email)}
              </span>
            </div>
            <button
              type="button"
              onClick={onLogout}
              className="mt-2 text-xs text-slate-500 transition-colors hover:text-violet-600 dark:text-slate-400 dark:hover:text-violet-300"
            >
              登出
            </button>
          </>
        )}
      </div>
    </aside>
  )
}

export default Sidebar
