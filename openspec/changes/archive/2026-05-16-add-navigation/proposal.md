## Why

个人品牌站当前只有 Hero 区，访客滚下去之后没有任何 wayfinding，也没法快速跳回顶部或定位到将来要做的 projects / contact section。需要一个固定在顶部的导航条作为页面的"骨架"，既提供品牌识别（左侧 logo/名字），也提供跨 section 的快速跳转能力。本 change 只做导航本身，不做导航指向的目标 section（projects / contact 由后续 change 引入；当前点击锚点不存在时浏览器原生无副作用即可）。

## What Changes

- 新增固定顶部导航条组件 `NavBar`：
  - 左侧：站点名（沿用 Hero 的"你的姓名"占位文案 / 纯文字 logo）
  - 右侧：三条锚点链接「首页」`#hero`、「项目」`#projects`、「联系我」`#contact`
  - 链接点击：依赖全局 `scroll-behavior: smooth`（由 `add-hero-section` 已引入），原生 `<a href="#...">` 即可平滑滚动；锚点不存在时浏览器自身无副作用
- **"切换时背景模糊"语义敲定为**「滚动到 Hero 顶部时透明 / 向下滚动后导航出现半透明 + backdrop-blur 毛玻璃背景」（即"frosted glass nav on scroll"模式）
  - 实现：监听 `window.scrollY`，过阈值（如 24px）切换一个 `scrolled` 类
- 暗色模式：导航在 scrolled 状态下亮色为 `bg-white/60 backdrop-blur-md`，暗色为 `bg-slate-900/60 backdrop-blur-md`
- 移动端（`< 768px`）：三个中文链接并排显示，不做汉堡菜单
- 在 `App.tsx` 顶层装入 `<NavBar />`，与既有的 `<DarkModeToggle />` 共存（NavBar 占据顶部条，DarkModeToggle 仍在右上角浮动，可被 NavBar 内吸收或两者并存，由 design 决定）
- 给 `HeroSection` 的 `<section>` 加 `id="hero"`（已存在 ✓），不需要改 HTML 结构

**Out-of-scope（严禁实现）：**
- 不做搜索框 / 搜索功能
- 不做多级下拉菜单（hover / click 弹出二级面板）
- 不做用户登录、注册、个人中心入口
- 不实现 projects / contact section 本身（本次只做导航，目标 section 由后续 change）
- 不做"点击链接时给页面加蒙版"那种 transition blur 效果
- 不做"当前 section 高亮"等 scroll-spy 行为（可作为下一次 enhancement，不在本 change 范围）

## Capabilities

### New Capabilities
- `navigation`：固定顶部导航条，含品牌区、锚点链接、滚动后的毛玻璃背景态、暗色支持

### Modified Capabilities

（无——hero-section / theme-switcher 不需要任何 spec 改动；NavBar 与它们 orthogonal）

## Impact

- **新增文件**：`src/components/NavBar.tsx`
- **修改文件**：
  - `src/App.tsx`（顶层引入 `<NavBar />`）
  - 可能需要把 `<DarkModeToggle />` 从 `App.tsx` 顶层移动到 `<NavBar />` 内部右侧 —— 由 design.md 决定（出于视觉一致性更倾向于"装入 NavBar 右侧"）
- **不修改文件**：`HeroSection.tsx`（仍然只负责自己那一屏；id="hero" 已经存在）、所有 hooks
- **新增依赖**：无（用 React 自带 `useEffect` 监听 scroll；无 `react-scroll`、`framer-motion` 等）
- **性能影响**：scroll 监听 throttled 一次每帧（rAF），不影响首屏；NavBar 自身体积 < 1KB minified
- **可访问性影响**：NavBar 用语义化 `<nav>` 标签 + `aria-label`，链接为标准 `<a>`，键盘可聚焦；scrolled 状态切换不影响可访问性
