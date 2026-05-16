## Context

页面当前由 `App.tsx` 装载 `<HeroSection />` + 右上角浮动的 `<DarkModeToggle />`。HeroSection 用 `min-h-svh` 全屏占据首屏，里面的 CTA 按钮通过 `<a href="#projects">` + 全局 `scroll-behavior: smooth` 实现平滑滚动（hero-section 现有 spec）。

加导航条需要解决两个关键问题：
1. 与 Hero 全屏布局共存——nav 必须 fixed，不挤占 Hero 高度
2. 「滚动后毛玻璃」状态切换需要一个 scroll 监听，必须确保不卡顿、有 cleanup

## Goals / Non-Goals

**Goals:**
- `<nav>` 固定在视口顶部，跨所有 section 持续可见
- 左品牌区 + 右链接区两栏布局，移动端不挤
- 三个锚点链接平滑跳转（依赖现有 `scroll-behavior: smooth`，无需 JS 滚动控制）
- 顶部初始态：透明（不遮挡 Hero 渐变/粒子的视觉张力）
- 滚动过阈值：半透明 + backdrop-blur 毛玻璃背景，亮/暗各一套色，并加一条淡边框增加层次
- 暗色模式由现有 `<html>.dark` class 驱动，nav 仅用 `dark:` 前缀
- DarkModeToggle 整合到 NavBar 右侧（视觉一致，省去浮动按钮）
- 键盘可访问：链接 focus-visible 描边，nav 整体 `aria-label`

**Non-Goals:**
- 不做 scroll-spy（当前 section 高亮）——本 change 不涉及
- 不做汉堡菜单——移动端宽度（≥ 320px）三个中文短链接并排够用
- 不做"滚动方向感知"（向下滚隐藏 / 向上滚显示）——超出本次需求
- 不做点击 transition blur 蒙版
- 不引入任何动画库
- 不做"页面顶部进度条"

## Decisions

### 决策 1：scroll 监听的实现方式——`window.addEventListener('scroll')` + rAF 节流，还是 `IntersectionObserver`？

选择：**`window.addEventListener('scroll', handler, { passive: true })` + 闭包内做 `requestAnimationFrame` 节流**

```ts
let ticking = false
const onScroll = () => {
  if (ticking) return
  ticking = true
  requestAnimationFrame(() => {
    setScrolled(window.scrollY > 24)
    ticking = false
  })
}
```

原因：
- 我们只需要一个布尔阈值（`scrollY > 24px`），不需要"哪个 section 在视口里"的精细信息——IntersectionObserver 杀鸡用牛刀。
- `passive: true` 让浏览器不必等 handler 决定是否 preventDefault，scroll 性能不受影响。
- rAF 节流确保 setState 不超过 60Hz；handler 本身只读 `scrollY` 和写 `ticking`，开销几乎为 0。
- 备选 `IntersectionObserver(target=Hero, rootMargin='-24px')` 也能实现，但 Hero section 被卸载或重组时 observer 会失效，scroll handler 与 DOM 结构解耦更稳。

### 决策 2：阈值 = 24px，不是 0 / 不是 hero 高度

选择：**`window.scrollY > 24` 作为切换阈值**

原因：
- `> 0` 的话页面刚加载（某些浏览器 restore scroll position 时 scrollY 短暂 > 0）就会闪一下 backdrop-blur，体验糟。
- `> heroHeight` 等价"完全离开 Hero 才出现"，太晚，访客在 Hero 中下半段往下滚已经看不到顶部内容了。
- 24px 是经验值，相当于"用户开始有意向下滚"的最小确认距离，既避免 scroll restore 误触，也提供即时反馈。

### 决策 3：scrolled 状态用 React state，不用直接操作 className

选择：**`const [scrolled, setScrolled] = useState(false)`**

原因：
- React 单一数据源，方便给 nav 切换 className（`bg-transparent` ↔ `bg-white/60 backdrop-blur-md`）。
- 不必担心 className 在 React 重渲时被覆盖。
- 性能开销：scrolled 状态在过阈值时切换 1 次，向回滚再回到上方时切换 1 次，60Hz × 长会话也最多每秒切换 0~2 次，完全可忽略。

### 决策 4：DarkModeToggle 放在 NavBar 内部，删除 App.tsx 顶层的浮动定位

选择：**`<NavBar />` 右侧从左到右是「项目 / 联系我 / 首页 / [↕] DarkModeToggle」**——把已有的浮动 DarkModeToggle 移进来

原因：
- 视觉一致：所有顶部 UI 集中在同一条 nav 上，避免右上角既有 nav 又有浮动按钮的"两张皮"。
- 代码更内聚：DarkModeToggle 不再需要 `fixed right-4 top-4`，由 NavBar 的 flex 布局决定位置。
- 移动端响应式更顺：nav 右侧的 flex gap 控制所有元素间距，不会冲突。

风险：DarkModeToggle 当前是独立组件，移进 NavBar 后耦合略升高。Mitigation：保持 DarkModeToggle 是独立组件，NavBar 只 import + 渲染，不做内联——耦合限制在 import 层。

### 决策 5：nav 内左侧品牌——纯文字，沿用 Hero 占位

选择：**`<a href="#hero" className="text-base font-semibold tracking-tight">你的姓名</a>`**——可点击，点击回顶

原因：
- 不引入图标资源/SVG logo，零依赖。
- 文字可点击 = 多一个"回 hero 顶部"的入口，UX 增益高。
- 后续要换真 logo，只替换 NavBar 内一个元素，影响面极小。

### 决策 6：链接渲染——数组 + map，不是硬编码三个 `<a>`

选择：**`const links = [{ href: '#hero', label: '首页' }, ...]` + `links.map(...)`**

原因：
- 三个链接现在虽然少，但未来要加（如博客）时改一行数据即可。
- 渲染样式只写一次，consistency 强制保证。
- 体积没有显著差异。

### 决策 7：nav 的 z-index 与 Hero 内容卡片的关系

选择：**nav 用 `z-50`（与原 DarkModeToggle 固定容器同级），Hero 内容卡片仍 `z-10`**

原因：
- nav 必须始终在最上层（fixed + 永远可见）。
- Hero 内的渐变层（z-0）、Canvas 粒子（z-0）、内容卡片（z-10）层级保持，nav 在 z-50 不冲突。
- DarkModeToggle 原本在 `<div className="fixed ... z-50">` 里，整合进 nav 后仍然继承 z-50 上下文。

### 决策 8：scrolled 状态下的边框

选择：**`scrolled` 时加 `border-b border-slate-200/60 dark:border-slate-800/60`**

原因：
- backdrop-blur 在 Hero 极淡渐变上对比度不够时，毛玻璃边缘会"糊"成一条灰带——加一条 1px 半透明边框形成明确的"边界感"。
- 透明态（顶部 Hero）不加边框，nav 完全"消失"在背景里，视觉张力更强。

## Risks / Trade-offs

- **`backdrop-filter: blur` 在旧浏览器/无障碍模式上可能不支持** → 降级表现是看到一个 `bg-white/60` 半透明色块（没有模糊），可读性依然 OK，无 JS 报错。Tailwind `backdrop-blur-md` 编译为 `backdrop-filter: blur(12px)`，主流浏览器（Chrome 76+/Safari 9+/Firefox 103+）全部支持。
- **scroll restore 早期触发 scrolled 状态** → 阈值 24px 已经 mitigated；如果还想保险，可以在初始挂载时延迟 1 个 rAF 再判定，但本 change 不做。
- **fixed nav 遮挡 Hero 内容**？ → Hero 用 `min-h-svh` 占满视口，nav fixed 在 top，它们 stacking 而不是"挤"，Hero 内容卡片本来在 vertical center 不会被遮挡。Hero CTA 在底部偏下，也不被 nav 挡。
- **`<a href="#projects">` 锚点不存在** → 浏览器原生：URL 更新成 `/#projects`，无滚动、无错误（与 Hero CTA 行为一致）。
- **首页 `#hero` 锚点存在 vs 滚动到 0** → Hero section 有 id="hero"，点击「首页」会滚到 hero section 顶部，等价于回 0；不需要 JS 处理。
- **scroll handler 不正确 cleanup** → useEffect return 内 `removeEventListener` 必须配 `{ passive: true }` 是 add 时的选项，remove 时不必带 options，但 handler 引用必须一致。

## Migration Plan

- 新增组件 + 修改 `App.tsx`（DarkModeToggle 从顶层移入 NavBar）
- 无 DB、无 API、无依赖变更
- 回滚：`git revert` 即可

## Open Questions

- 无（移动端策略、blur 语义、Toggle 位置已在 propose 阶段敲定）
