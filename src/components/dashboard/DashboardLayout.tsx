import type { ReactNode } from 'react'
import Sidebar from './Sidebar'
import TopBar from './TopBar'

function DashboardLayout({ children }: { children?: ReactNode }) {
  return (
    <div className="min-h-svh bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <Sidebar />
      <div className="lg:pl-64">
        <TopBar />
        <main className="px-6 py-6 sm:px-8 sm:py-8">{children}</main>
      </div>
    </div>
  )
}

export default DashboardLayout
