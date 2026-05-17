function AuthSplash() {
  return (
    <div className="flex min-h-svh items-center justify-center bg-slate-50 text-slate-500 dark:bg-slate-950 dark:text-slate-400">
      <div className="flex items-center gap-3">
        <span
          aria-hidden="true"
          className="inline-block h-3 w-3 animate-pulse rounded-full bg-violet-500 dark:bg-violet-400"
        />
        <span className="text-sm">载入中…</span>
      </div>
    </div>
  )
}

export default AuthSplash
