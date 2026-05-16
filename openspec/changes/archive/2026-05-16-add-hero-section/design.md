## Context

当前 `src/App.tsx` 为 Vite 默认模板，没有个人内容。需要在不引入额外依赖的前提下，实现一个全屏科技感 Hero Section，支持明/暗切换，并保持首屏加载 < 2 秒。

## Goals / Non-Goals

**Goals:**
- 用 `HeroSection` 组件替换默认模板
- Canvas 粒子层叠加在 CSS 渐变背景上（纯静态，无动画）
- 暗色模式通过 `<html class="dark">` 驱动，配合 Tailwind `darkMode: 'class'`
- `useTheme` hook 优先读取 localStorage，降级到 `prefers-color-scheme`
- `index.html` 内联同步脚本防止 FOUC（暗色闪白）
- 移动端 Canvas 粒子数量自动减少

**Non-Goals:**
- 不做粒子动画（粒子静态渲染到 Canvas，不随时间移动）
- 不做导航栏
- 不做后端 API
- 不引入 tsParticles、Three.js 等第三方粒子库

## Decisions

### 决策 1：背景实现 — Canvas 自写 vs 第三方库

选择：**Canvas 自写（useParticles hook）**

原因：tsParticles ~150KB，Three.js ~500KB，均超出性能预算。自写 Canvas 粒子零依赖，bundle 不增大，完全可控。粒子为静态点阵，无需动画循环，单次 `drawImage` 即可。

备选方案：CSS `conic-gradient` 动画——视觉太弱，无真实粒子感；排除。

### 决策 2：暗色模式 — class 策略 vs media 策略

选择：**class 策略（`darkMode: 'class'` on `<html>`）**

原因：用户需要手动切换按钮，媒体查询策略不支持手动覆盖。class 策略配合 localStorage 持久化，体验最佳。

### 决策 3：FOUC 防止 — 内联脚本

在 `index.html` `<head>` 最早位置插入同步 `<script>`，读取 localStorage 并立即写入 `<html>` class，在 React hydration 之前完成，避免闪烁。

### 决策 4：粒子数量 — 响应式

通过 `window.innerWidth` 判断断点：
- 移动端（< 768px）：30 粒子
- 桌面端（≥ 768px）：80 粒子

### 决策 5：CTA 跳转目标

CTA 按钮使用锚点 `href="#projects"` 平滑滚动。当前 projects section 不存在，按钮暂时无效果（滚动到底部），待后续迭代添加 projects section 时自动生效。

## Risks / Trade-offs

- **Canvas 未支持** → 极罕见，降级为纯 CSS 渐变背景（Canvas 层不渲染，内容层正常显示）
- **粒子与文字对比度** → 粒子颜色限定为低饱和度、低不透明度，内容层加半透明背板作保险
- **`prefers-reduced-motion`** → Canvas 不绘制粒子，仅渲染纯渐变背景
