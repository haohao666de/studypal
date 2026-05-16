## Phase 1. NavBar 静态结构

- [x] 1.1 创建 `src/components/NavBar.tsx`，函数式组件骨架，导出默认
- [x] 1.2 顶层用 `<nav aria-label="主导航">` 语义化标签 + Tailwind `fixed inset-x-0 top-0 z-50`
- [x] 1.3 内部一行 flex：`mx-auto flex max-w-6xl items-center justify-between px-6 py-3 sm:px-8`

## Phase 2. 品牌区 + 链接数组

- [x] 2.1 定义 `const links = [{ href: '#hero', label: '首页' }, { href: '#projects', label: '项目' }, { href: '#contact', label: '联系我' }]`
- [x] 2.2 左侧渲染品牌 `<a href="#hero">你的姓名</a>`，字号 `text-base font-semibold tracking-tight`
- [x] 2.3 右侧 `<ul>` + `links.map`，每个链接 `text-sm font-medium`，hover/focus 样式（`hover:text-violet-600 dark:hover:text-violet-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 rounded-md px-2 py-1`）
- [x] 2.4 右侧链接列表与品牌区之间放 `gap-1 sm:gap-2`，链接之间也用 flex `gap-1`

## Phase 3. 滚动态切换

- [x] 3.1 引入 `useState<boolean>(false)` 跟踪 `scrolled` 状态
- [x] 3.2 在 `useEffect` 内实现 rAF-throttled scroll handler：`let ticking = false; const onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(() => { setScrolled(window.scrollY > 24); ticking = false; }) } }`
- [x] 3.3 `window.addEventListener('scroll', onScroll, { passive: true })`，挂载时立刻执行一次 `onScroll()` 处理 scroll restore 场景
- [x] 3.4 cleanup：`window.removeEventListener('scroll', onScroll)`

## Phase 4. 背景态样式

- [x] 4.1 nav className 按 `scrolled` 三段组合：
  - 公共：`fixed inset-x-0 top-0 z-50 transition-colors duration-200`
  - 透明态：`bg-transparent`
  - 毛玻璃态：`bg-white/60 backdrop-blur-md border-b border-slate-200/60 dark:bg-slate-900/60 dark:border-slate-800/60`
- [x] 4.2 验证 `transition-colors` 不会让透明 → 毛玻璃出现"半透抖动"（如有问题改为 `transition-[background,backdrop-filter] duration-200`）

## Phase 5. DarkModeToggle 整合

- [x] 5.1 在 NavBar 右侧三个链接之后渲染 `<DarkModeToggle />`，加 `ml-2` 与最后一个链接拉开距离
- [x] 5.2 修改 `src/App.tsx`：删除原顶层 `<div className="fixed right-4 top-4 z-50 ..."><DarkModeToggle /></div>`，改为在顶层渲染 `<NavBar />`
- [x] 5.3 确认 HeroSection 的 id="hero" 已存在（应已存在；不存在则补上）

## Phase 6. 可访问性 & 边界

- [x] 6.1 确认所有 `<a>` 都有 `focus-visible:ring` 样式，Tab 键能逐一聚焦
- [x] 6.2 在 DevTools 测试 `prefers-reduced-motion: reduce` 下 `transition-colors` 是否会被压制（Tailwind motion-safe 修饰可选；本 change 不强制）
- [x] 6.3 测试缩到 320px 宽度，nav 不出现横向滚动

## Phase 7. 验收

- [x] 7.1 启动 dev server，验证 NavBar 在 Hero 顶部为透明，向下滚动 > 24px 出现毛玻璃 + 边框
- [x] 7.2 点击「首页」/「项目」/「联系我」三个链接：首页平滑回顶，项目/联系我因锚点不存在浏览器无副作用（URL 更新但不滚动）
- [x] 7.3 切换暗色：NavBar 的 scrolled 态背景从 `bg-white/60` 变 `bg-slate-900/60`，文字色对应切换
- [x] 7.4 移动端模拟 375px：品牌 + 三链接 + Toggle 五个元素并排不挤、不溢出
- [x] 7.5 卸载组件（HMR 触发即可）→ Console 无"setState on unmounted component"警告

## Phase 8. 类型与构建

- [x] 8.1 `npx tsc -b --noEmit` 通过
- [x] 8.2 `npm run build` 通过，bundle 增量 < 1KB（NavBar 纯逻辑无新依赖）
