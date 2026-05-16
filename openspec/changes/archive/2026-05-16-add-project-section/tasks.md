## Phase 1. 数据层

- [x] 1.1 创建 `src/data/projects.ts`，定义 `export type Project = { slug: string; name: string; description: string; github: string }`
- [x] 1.2 在同文件导出 `export const projects: Project[] = [...]`，预填 **4 条占位项目**（slug 用 `project-1` ~ `project-4`，name/description 为中文占位文案，github 字段统一用 `https://github.com/` 顶级 URL）

## Phase 2. ProjectCard 组件

- [x] 2.1 创建 `src/components/ProjectCard.tsx`，函数式组件，props: `{ project: Project }`
- [x] 2.2 顶部渲染 16:9 渐变占位块：`<div className="aspect-video bg-gradient-to-br from-violet-200 to-sky-200 dark:from-violet-900 dark:to-slate-800 flex items-center justify-center">`，中央 `<span className="text-5xl font-bold text-white/70">{project.name[0]}</span>`
- [x] 2.3 下方 `<h3>` 渲染 `project.name`，类名 `mt-4 text-xl font-semibold text-slate-900 dark:text-slate-100`
- [x] 2.4 再下 `<p>` 渲染 `project.description`，`mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300 line-clamp-2`
- [x] 2.5 底部 GitHub `<a>` 链接，`target="_blank" rel="noopener noreferrer"`，外观为 outline 按钮：`mt-4 inline-flex items-center gap-2 rounded-full border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:border-violet-500 hover:text-violet-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 dark:border-slate-700 dark:text-slate-200 dark:hover:border-violet-400 dark:hover:text-violet-300`
- [x] 2.6 GitHub 按钮内联 GitHub mark SVG（24×24，`fill="currentColor"`）+ 文字 "GitHub"
- [x] 2.7 卡片根元素是 `<article>`，类名包含：`group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-all duration-200 hover:-translate-y-1 hover:border-violet-300 hover:shadow-xl dark:border-slate-800 dark:bg-slate-900 dark:hover:border-violet-500`

## Phase 3. ProjectsSection 组件

- [x] 3.1 创建 `src/components/ProjectsSection.tsx`，函数式组件
- [x] 3.2 顶层 `<section id="projects" className="bg-slate-50 py-20 dark:bg-slate-950 sm:py-28">`
- [x] 3.3 内部容器 `<div className="mx-auto max-w-6xl px-6 sm:px-8">`
- [x] 3.4 顶部 `<h2 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-4xl">项目</h2>`，下方 `<p className="mt-3 text-base text-slate-600 dark:text-slate-300">一些我做过、还在做、想做的事</p>`（可选简介）
- [x] 3.5 卡片网格 `<div className="mt-10 grid gap-6 sm:grid-cols-2">{projects.map(p => <ProjectCard key={p.slug} project={p} />)}</div>`
- [x] 3.6 从 `../data/projects` import `projects`

## Phase 4. 装配到 App.tsx

- [x] 4.1 在 `src/App.tsx` 中 import `ProjectsSection`
- [x] 4.2 在 `<HeroSection />` 之后渲染 `<ProjectsSection />`
- [x] 4.3 验证 Hero CTA 锚点 `#projects` 已经存在于现有 `HeroSection.tsx`（应该是；不需要修改）
- [x] 4.4 验证 NavBar「项目」链接 href 是 `#projects`（应该是；不需要修改）

## Phase 5. 视觉验收

- [x] 5.1 启动 dev server，确认 Project Section 出现在 Hero 之下，标题「项目」可见，4 卡片 2×2 网格
- [x] 5.2 桌面端鼠标悬浮一张卡片：lift 4px、shadow 加深、border 微紫；离开回归基线
- [x] 5.3 点击 Hero CTA「查看项目」按钮：页面平滑滚动到项目区顶部
- [x] 5.4 点击 NavBar「项目」链接：行为一致
- [x] 5.5 点击卡片内 GitHub 按钮：新标签页打开（URL 为占位 `https://github.com/`，跳到 GitHub 首页即可）
- [x] 5.6 切换暗色：卡片底色、渐变占位、文字、border、按钮全部切换为暗色
- [x] 5.7 移动端模拟 375px：单列网格，卡片宽度跟随容器，无横向滚动
- [x] 5.8 Tab 键浏览：焦点能依次落到 4 个 GitHub 按钮上，focus ring 可见

## Phase 6. 类型与构建

- [x] 6.1 `npx tsc -b --noEmit` 通过
- [x] 6.2 `npm run build` 通过，bundle 增量合理（< 3KB gzip，因 4 张卡片 + section + 数据增加的纯 markup）
