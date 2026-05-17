import DashboardLayout from '../components/dashboard/DashboardLayout'

function GoalsPage() {
  return (
    <DashboardLayout>
      <section
        aria-label="学习目标"
        className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm dark:border-slate-800 dark:bg-slate-900"
      >
        <h1 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
          学习目标
        </h1>
        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
          即将到来：在这里设置长期与短期学习目标，跟踪完成情况，并与统计数据关联。
        </p>
      </section>
    </DashboardLayout>
  )
}

export default GoalsPage
