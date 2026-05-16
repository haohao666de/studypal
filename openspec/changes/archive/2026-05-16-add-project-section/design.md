## Context

`App.tsx` 当前结构：

```tsx
<>
  <NavBar />
  <HeroSection />
</>
</>
```

Hero CTA `<a href="#projects">` 和 NavBar 的「项目」链接早就指向 `#projects`，但目标 section 不存在 → 浏览器原生 no-op。本 change 补上目标 section，让两条已存在的链接路径"通电"。

页面将变成：

```
NavBar (fixed top)
├─ Hero (min-h-svh, id="hero")
└─ ProjectsSection (id="projects")  ← 本次新增
```

## Goals / Non-Goals

**Goals:**
- 一个挂 `id="projects"` 的 `<section>`，让既有 anchor 立刻 work
- 4 张卡片 2×2 网格在桌面端、单列在移动端
- 每卡：截图占位（16:9 渐变块） + 项目名 + 简介 + GitHub 链接
- 悬浮微特效：lift（translate-y-1） + shadow 加深 + border 微变色
- 暗色模式经 `dark:` 前缀覆盖所有配色
- 占位数据写在 `src/data/projects.ts`，方便后续单文件替换
- 卡片是 `<article>` + `<h3>` 语义化，GitHub 外链 `target="_blank" rel="noopener noreferrer"`

**Non-Goals:**
- 不做项目详情页（卡片不可点；唯一外链是 GitHub 按钮）
- 不做搜索 / 过滤 / 排序
- 不做技术栈标签
- 不做 live demo 链接
- 不做分页 / "加载更多"
- 不引入图片优化库（`<img>` 用 `loading="lazy"`，仅此）
- 不做卡片入场动画 / 滚动到视口才显示
- 不做"特色"标记

## Decisions

### 决策 1：组件分层——`ProjectsSection` + `ProjectCard` 两个文件，不是单文件

选择：**两个组件文件**

```
src/components/ProjectsSection.tsx  // section 容器、标题、grid
src/components/ProjectCard.tsx      // 单卡片
```

原因：
- 卡片样式（悬浮特效、布局、暗色）有相当篇幅；放进 ProjectsSection 一个文件会让该文件 > 80 行混杂两种关注点。
- ProjectCard 独立后，单元测试 / Storybook 接入门槛低（虽然本 change 不写测试）。
- 4 张卡片只是当前数量，未来若加到 8 张，ProjectCard 抽出后 grid 不需要任何改动。

### 决策 2：数据存放——`src/data/projects.ts` 独立模块

选择：**`src/data/projects.ts` 导出 `Project[]`**

```ts
export type Project = {
  slug: string        // 唯一 key，用作 React key 与未来路由
  name: string
  description: string // 1–2 句话简介
  github: string      // 完整 URL
  // image 字段先留空，未来塞 src/assets/projects/<slug>.png 的 import 引用
}
export const projects: Project[] = [...]
```

原因：
- 数据与展示分离，未来给项目加字段（如 demo、tags）只动一个文件类型 + 数据。
- ProjectsSection 只关心 "渲染一个 Project 数组"，不关心数据是怎么来的——将来要切到 CMS / API 只换 import 来源。
- TypeScript 类型让"必填字段"在编辑数据时被静态检查。

备选：直接写在 ProjectsSection 组件内的 `const projects = [...]`——拒绝，因为后续修改数据需要碰组件代码，违反"数据与表现分离"。

### 决策 3：占位截图——纯 CSS 渐变块 + 项目名首字母大字

选择：**`ProjectCard` 内部用 `<div>` 渲染 16:9 渐变块，中央叠加项目名首字母**

```tsx
<div className="aspect-video bg-gradient-to-br from-violet-200 to-sky-200 dark:from-violet-900 dark:to-slate-800 flex items-center justify-center">
  <span className="text-5xl font-bold text-white/70">{name[0]}</span>
</div>
```

原因：
- 零额外资源，零外部请求，零 git 体积。
- 即时可视化，不像"图裂"那么尴尬。
- 后续真图来时，把 `<div>` 换成 `<img loading="lazy" />` 就行——切换成本极低。

### 决策 4：网格断点——`grid-cols-1 sm:grid-cols-2`

选择：**`grid grid-cols-1 sm:grid-cols-2 gap-6`**

原因：
- 4 张卡片 `2×2` 在 ≥640px 屏幕上是黄金布局——视觉对称、密度合适。
- 不用 `lg:grid-cols-3` 因为 4 / 3 = 1 余 1，第二排只 1 卡片会显得稀。
- 移动端单列保证卡片在窄屏上不被压扁。

### 决策 5：悬浮微特效——translate-y-1 + shadow 加深 + border 微变色

选择：**Tailwind `transition` + `hover:`/`group-hover:`**

```tsx
className="
  group rounded-2xl border border-slate-200
  bg-white shadow-sm
  transition-all duration-200
  hover:-translate-y-1 hover:shadow-xl hover:border-violet-300
  dark:border-slate-800 dark:bg-slate-900
  dark:hover:border-violet-500
"
```

原因：
- "微" 的定义：每一项变化都小（-translate-y-1 = -4px、shadow-sm → shadow-xl 视觉层级提升 2 档、border 色稍微往主题色靠）。
- 不做 scale（怕和邻居重叠 / 撑破 grid gap）。
- 不做 opacity 变化（莫名其妙的"半透 hover"是反模式）。
- `transition-all` 在这里可接受：变化的只有 transform/shadow/border-color 三个属性，且都不会引起 layout reflow（translate 走 compositor）。

### 决策 6：reduced-motion 守卫——可选不做

选择：**不做特殊处理**

原因：
- Tailwind 默认 transition 在 `prefers-reduced-motion: reduce` 时**不会**自动禁用（除非用 `motion-safe:`/`motion-reduce:` 修饰）。
- 但本特效是 hover 触发（用户主动），且变化幅度极小（-4px）；reduced-motion 用户已经主动选了减少动效，hover 不属于"环境动画"，这点小 lift 不构成困扰。
- 如未来 spec 要严格遵守 reduced-motion，把 `transition-all` 加 `motion-safe:` 前缀即可——本 change 不预先实现。

### 决策 7：GitHub 按钮样式——边框型按钮，不抢卡片视觉

选择：**`<a>` 渲染为 `inline-flex items-center gap-2 rounded-full border` 风格**，比 CTA 主按钮淡

原因：
- CTA 已经是紫色实心圆角按钮（HeroSection 内）；这里如果再做实心紫，重复且抢视觉。
- 卡片自己有 hover lift 微特效，GitHub 按钮只是次级 CTA，用 outline 风格。
- 按钮内联 GitHub 图标（用 SVG 内联，不引入图标库）。

### 决策 8：图片 lazy loading——使用 `<img loading="lazy">`

选择：**未来真图来后用原生 lazy（无需 IntersectionObserver）**

原因：
- CLAUDE.md 项目原则明示「所有图片使用 lazy loading」。
- 本 change 还没真图，占位 `<div>` 没必要 lazy；但 design 这里**预先声明**：换图时必须带 `loading="lazy"`，避免遗漏。

### 决策 9：section 间距 / 上下 padding

选择：**`py-20 sm:py-28` + 顶部不预留 NavBar 偏移**

原因：
- ProjectsSection 自身 `py-20`（80px）上下空气，让它与 Hero 视觉分开。
- 不预留 nav 偏移：NavBar 是 fixed，scroll 到 `#projects` 时浏览器原生 anchor 行为会把 section 顶部对齐到 viewport 顶部，NavBar 会**遮住** section 最上面那条 padding 的一部分——这是预期的：那是 padding 不是内容，被遮住没问题。如果要避免，可以加 `scroll-mt-20`，但本 change 不做（spec 没要求"内容距 NavBar 视觉距离"）。

## Risks / Trade-offs

- **占位渐变块 vs 真截图差距大** → 替换成 `<img loading="lazy" />` 时可能要重新调 padding/aspect ratio。Mitigation：占位 `<div>` 用 `aspect-video` 16:9，真图也按 16:9 来就保持一致。
- **悬浮特效在 touch device 上没有 hover 状态** → 触屏上卡片是"死的"。这是 CSS hover 的固有限制，不做特殊处理（spec 也没要求）。
- **GitHub 链接占位是 `#`** → 用户点击占位卡片的 GitHub 按钮会跳到当前页 URL 加上 `#`（无副作用，但不优雅）。Mitigation：占位数据里用 `https://github.com/` 顶级（点击跳 GitHub 首页，比页内锚点稍好）。
- **scrollY 经过 ProjectsSection 时 NavBar 仍处于毛玻璃态** → 期望行为，无修复必要。
- **Hero 的 reduced-motion 用户来到 projects 区域**：项目区无 prefers-reduced-motion 相关行为（无入场动画），全员看到的都是静态布局，没问题。

## Migration Plan

- 新增组件 + 数据文件 + 一处 `App.tsx` 装入。无 DB、无 API、无依赖变更
- 回滚：`git revert` 即可
- 后续替换真截图：把 `src/data/projects.ts` 中 image 字段填上、替 `ProjectCard` 内占位 `<div>` 为 `<img>`——单文件改动

## Open Questions

- 无（项目数据本身（4 个项目的真实名称/简介/链接）由用户后续编辑 `src/data/projects.ts`，本 change 不替代）
