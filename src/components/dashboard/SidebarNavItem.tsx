import { Link, useLocation } from 'react-router-dom'
import type { NavItem } from '../../data/study/navigation'
import { NavIcon } from './icons'

function SidebarNavItem({ item }: { item: NavItem }) {
  const location = useLocation()
  const baseClass =
    'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors'
  const activeClass =
    'bg-violet-100 text-violet-700 dark:bg-violet-900/40 dark:text-violet-200'
  const inactiveClass =
    'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-slate-100'

  const isActive =
    item.path === '/'
      ? location.pathname === '/'
      : location.pathname === item.path || location.pathname.startsWith(`${item.path}/`)

  const classes = `${baseClass} ${isActive ? activeClass : inactiveClass} w-full text-left`

  return (
    <Link to={item.path} aria-current={isActive ? 'page' : undefined} className={classes}>
      <NavIcon name={item.icon} className="h-5 w-5 shrink-0" />
      <span>{item.label}</span>
    </Link>
  )
}

export default SidebarNavItem
