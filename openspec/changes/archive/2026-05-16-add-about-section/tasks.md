## Phase 1. 组件骨架

- [x] 1.1 创建 `src/components/AboutSection.tsx`，函数式组件，默认导出
- [x] 1.2 顶层 `<section id="about" className="bg-white py-20 dark:bg-slate-950 sm:py-28">`
- [x] 1.3 内部容器 `<div className="mx-auto max-w-6xl px-6 sm:px-8">`

## Phase 2. 区块标题

- [x] 2.1 `<h2 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-4xl">关于我</h2>`
- [x] 2.2 下方副标题 `<p className="mt-3 text-base text-slate-600 dark:text-slate-300">不擅长被一句话定义，但还是给你写了三段。</p>`

## Phase 3. 双列布局 + 照片占位

- [x] 3.1 在标题下添加 `<div className="mt-12 grid grid-cols-1 gap-10 lg:grid-cols-2 lg:gap-16">`
- [x] 3.2 第一列：照片占位 `<div aria-hidden="true" className="flex aspect-[4/5] items-center justify-center overflow-hidden rounded-3xl bg-gradient-to-br from-violet-200 to-sky-200 dark:from-violet-900 dark:to-slate-800">`
- [x] 3.3 占位中央首字母 `<span className="text-7xl font-bold text-white/70">你</span>`

## Phase 4. 三段简介

- [x] 4.1 在 AboutSection 内定义 `const paragraphs = ['段一占位...', '段二占位...', '段三占位...']`，每段 placeholder 写 ~2-3 句中文
- [x] 4.2 第二列：`<div className="space-y-4">`
- [x] 4.3 `<div>` 内 `paragraphs.map((p, i) => <p key={i} className="text-base leading-relaxed text-slate-600 dark:text-slate-300 sm:text-lg">{p}</p>)`

## Phase 5. 品牌标签

- [x] 5.1 在双列 grid 结束之后添加 `<div className="mt-12 flex justify-center lg:mt-16">`
- [x] 5.2 内部 `<span className="inline-flex items-center rounded-full border border-violet-400/40 bg-violet-50 px-5 py-2 text-base font-medium text-violet-700 dark:border-violet-500/40 dark:bg-violet-900/30 dark:text-violet-300">Johnson</span>`

## Phase 6. 装配到 App.tsx

- [x] 6.1 在 `src/App.tsx` 中 import `AboutSection`
- [x] 6.2 把 `<AboutSection />` 插入到 `<HeroSection />` 与 `<ProjectsSection />` 之间
- [x] 6.3 验证 App.tsx 渲染顺序：`<NavBar />` → `<HeroSection />` → `<AboutSection />` → `<ProjectsSection />`

## Phase 7. 视觉验收

- [x] 7.1 启动 dev server，从 Hero 滚动到 Projects 中间能看到 AboutSection；标题「关于我」可见
- [x] 7.2 桌面端（≥ 1024px）：左照片占位 + 右 3 段文字两列，等宽，列间隙合适
- [x] 7.3 移动端模拟 375px：单列堆叠（照片在上、文字居中、标签在下），无横向滚动
- [x] 7.4 中等屏（768-1023px）：仍单列堆叠（决策 2：lg 断点）
- [x] 7.5 切换暗色：背景从白变暗，占位渐变变暗紫，文字色对应，标签底色变 `violet-900/30`
- [x] 7.6 品牌标签居中显示在两列下方，与上方间距明显，不在两列内
- [x] 7.7 占位首字母"你"在屏幕阅读器（或 DevTools Accessibility tree）中不被读取（`aria-hidden`）

## Phase 8. 类型与构建

- [x] 8.1 `npx tsc -b --noEmit` 通过
- [x] 8.2 `npm run build` 通过，bundle 增量 < 1 KB gzip（纯 markup + 占位文字）
