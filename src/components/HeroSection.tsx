// Deprecated — not referenced by App; cleanup tracked in a follow-up change.
import { useRef } from 'react'
import { useParticles } from '../hooks/useParticles'

function HeroSection() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  useParticles(canvasRef)

  return (
    <section
      id="hero"
      className="relative flex min-h-svh items-center justify-center overflow-hidden bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100"
    >
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-br from-indigo-100 via-violet-50 to-sky-100 dark:from-slate-950 dark:via-violet-950 dark:to-slate-900"
      />

      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="absolute inset-0 h-full w-full"
      />

      <div className="relative z-10 mx-auto max-w-3xl rounded-3xl bg-white/40 px-8 py-10 text-center shadow-xl shadow-black/5 backdrop-blur-md dark:bg-slate-900/40 dark:shadow-black/20 sm:px-12 sm:py-14">
        <h1 className="text-4xl font-bold tracking-tight sm:text-5xl md:text-6xl">
          你的姓名
        </h1>
        <p className="mt-4 text-lg font-medium text-violet-600 dark:text-violet-300 sm:text-xl">
          职业 / 专业方向
        </p>
        <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-slate-600 dark:text-slate-300 sm:text-lg">
          一句话介绍 —— 描述你做什么、擅长什么、追求什么。
        </p>
        <div className="mt-10">
          <a
            href="#projects"
            className="inline-flex items-center justify-center rounded-full bg-violet-600 px-8 py-3 text-base font-semibold text-white shadow-lg shadow-violet-500/30 transition-colors hover:bg-violet-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 focus-visible:ring-offset-2 dark:bg-violet-500 dark:hover:bg-violet-400 dark:focus-visible:ring-offset-slate-950"
          >
            查看项目
          </a>
        </div>
      </div>
    </section>
  )
}

export default HeroSection
