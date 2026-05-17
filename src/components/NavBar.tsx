// Deprecated — not referenced by App; cleanup tracked in a follow-up change.
import { useEffect, useState } from 'react'
import DarkModeToggle from './DarkModeToggle'

const SCROLL_THRESHOLD = 24

const links = [
  { href: '#hero', label: '首页' },
  { href: '#projects', label: '项目' },
  { href: '#contact', label: '联系我' },
]

function NavBar() {
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    let ticking = false
    let rafId: number | null = null
    const onScroll = () => {
      if (ticking) return
      ticking = true
      rafId = requestAnimationFrame(() => {
        setScrolled(window.scrollY > SCROLL_THRESHOLD)
        ticking = false
        rafId = null
      })
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      window.removeEventListener('scroll', onScroll)
      if (rafId !== null) cancelAnimationFrame(rafId)
    }
  }, [])

  const baseClass = 'fixed inset-x-0 top-0 z-50 transition-colors duration-200'
  const scrolledClass = scrolled
    ? 'border-b border-slate-200/60 bg-white/60 backdrop-blur-md dark:border-slate-800/60 dark:bg-slate-900/60'
    : 'border-b border-transparent bg-transparent'

  return (
    <nav aria-label="主导航" className={`${baseClass} ${scrolledClass}`}>
      <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-3 sm:px-8">
        <a
          href="#hero"
          className="rounded-md px-2 py-1 text-base font-semibold tracking-tight text-slate-900 transition-colors hover:text-violet-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 dark:text-slate-100 dark:hover:text-violet-300"
        >
          你的姓名
        </a>
        <div className="flex items-center gap-1 sm:gap-2">
          <ul className="flex items-center gap-1">
            {links.map((link) => (
              <li key={link.href}>
                <a
                  href={link.href}
                  className="rounded-md px-2 py-1 text-sm font-medium text-slate-700 transition-colors hover:text-violet-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 dark:text-slate-200 dark:hover:text-violet-300"
                >
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
          <div className="ml-2">
            <DarkModeToggle />
          </div>
        </div>
      </div>
    </nav>
  )
}

export default NavBar
