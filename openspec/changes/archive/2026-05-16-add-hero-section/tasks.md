## Phase 1. 基础配置

- [x] 1.1 在 `tailwind.config` 中确认 `darkMode: 'class'` 已启用（Tailwind v4 检查方式）
- [x] 1.2 在 `index.html` `<head>` 最前位置插入内联同步脚本，读取 localStorage 并注入 `<html class="dark">`，防止 FOUC
- [x] 1.3 清理 `src/App.tsx` 中的 Vite 默认模板内容（logo、计数器、文档链接等）

## Phase 2. 主题切换

- [x] 2.1 创建 `src/hooks/useTheme.ts`：优先读取 localStorage，降级到 `prefers-color-scheme`，提供 `toggleTheme` 方法并在切换时写入 localStorage
- [x] 2.2 创建 `src/components/DarkModeToggle.tsx`：调用 `useTheme`，渲染一个图标切换按钮（明亮模式显示月亮图标，暗黑模式显示太阳图标）

## Phase 3. Canvas 粒子背景

- [x] 3.1 创建 `src/hooks/useParticles.ts`：接收 `canvasRef`，检测 `prefers-reduced-motion`，按断点（< 768px → 30 粒子，≥ 768px → 80 粒子）在 Canvas 上一次性绘制静态随机粒子点
- [x] 3.2 在 `useParticles` 中添加 `resize` 事件监听，窗口变化时重新适配 Canvas 尺寸并重绘粒子
- [x] 3.3 确保 `useParticles` 在组件卸载时移除 `resize` 监听（cleanup）

## Phase 4. Hero Section 组件

- [x] 4.1 创建 `src/components/HeroSection.tsx`：用 Tailwind 实现全屏容器（`min-h-screen flex items-center justify-center`），支持 `dark:` 前缀配色
- [x] 4.2 在 `HeroSection` 中添加 CSS 渐变背景层（亮色/暗色各一套渐变色），绝对定位铺满
- [x] 4.3 在 `HeroSection` 中添加 `<canvas>` 元素，绑定 `useParticles` hook，叠加在渐变层之上
- [x] 4.4 在内容层添加姓名（`h1`）、职业（副标题）、一句话介绍（段落）、CTA 按钮，z-index 高于 Canvas 层
- [x] 4.5 CTA 按钮实现：`href="#projects"`，使用 `scroll-behavior: smooth`（在 `index.css` 中全局设置），锚点不存在时无副作用

## Phase 5. 组装与验收

- [x] 5.1 在 `src/App.tsx` 中引入 `HeroSection` 和 `DarkModeToggle`，删除旧内容
- [x] 5.2 验证明亮模式：颜色配色、粒子可见、文字可读、CTA 按钮存在
- [x] 5.3 验证暗黑模式：点击切换按钮后配色切换、刷新后持久化
- [x] 5.4 验证移动端（375px 宽度模拟）：Hero 全屏、粒子数量少、无横向滚动
- [x] 5.5 验证 `prefers-reduced-motion`：粒子不绘制、仅渐变背景
