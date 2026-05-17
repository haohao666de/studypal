// Deprecated — not referenced by App; cleanup tracked in a follow-up change.
const paragraphs = [
  '段一占位。这里写一段简洁的自我介绍——你是谁、当前在做什么、最关心的方向是什么。两三句话即可。',
  '段二占位。这里展开你的背景与经历——学习路径、关键项目、积累的能力，构成"为什么是你"的依据。',
  '段三占位。这里收束在价值观与愿景——你信什么、想做成什么样的事、欢迎什么样的连接。',
]

function AboutSection() {
  return (
    <section
      id="about"
      className="bg-white py-20 dark:bg-slate-950 sm:py-28"
    >
      <div className="mx-auto max-w-6xl px-6 sm:px-8">
        <h2 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-4xl">
          关于我
        </h2>
        <p className="mt-3 text-base text-slate-600 dark:text-slate-300">
          不擅长被一句话定义，但还是给你写了三段。
        </p>

        <div className="mt-12 grid grid-cols-1 gap-10 lg:grid-cols-2 lg:gap-16">
          <div
            aria-hidden="true"
            className="flex aspect-[4/5] items-center justify-center overflow-hidden rounded-3xl bg-gradient-to-br from-violet-200 to-sky-200 dark:from-violet-900 dark:to-slate-800"
          >
            <span className="text-7xl font-bold text-white/70">你</span>
          </div>

          <div className="space-y-4">
            {paragraphs.map((p, i) => (
              <p
                key={i}
                className="text-base leading-relaxed text-slate-600 dark:text-slate-300 sm:text-lg"
              >
                {p}
              </p>
            ))}
          </div>
        </div>

        <div className="mt-12 flex justify-center lg:mt-16">
          <span className="inline-flex items-center rounded-full border border-violet-400/40 bg-violet-50 px-5 py-2 text-base font-medium text-violet-700 dark:border-violet-500/40 dark:bg-violet-900/30 dark:text-violet-300">
            Johnson
          </span>
        </div>
      </div>
    </section>
  )
}

export default AboutSection
