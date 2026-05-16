## Why

个人品牌站目前是 Vite 默认模板，缺乏任何个人化内容。Hero Section 是访客首眼看到的区域，直接决定第一印象。现在需要用一个视觉冲击力强的全屏 Hero 替换默认模板，展示个人身份与行动引导。

## What Changes

- 新增全屏 `HeroSection` 组件，替换现有 `App.tsx` 中的默认模板内容
- 新增 Canvas 粒子背景，叠加在 CSS 渐变底色之上
- 新增明亮/暗黑模式切换功能（`useTheme` hook + `DarkModeToggle` 组件）
- `<html>` 元素注入 `dark` class 驱动 Tailwind 暗色模式
- 删除原有默认模板中的 Vite/React logo、计数器按钮等无关内容

**Out-of-scope（严禁实现）：**
- 不做任何动画效果（粒子本身的静态渲染除外）
- 不做导航栏（Nav/Header）
- 不做任何后端 API

## Capabilities

### New Capabilities
- `hero-section`：全屏 Hero 区域，展示姓名、职业、一句话介绍及 CTA 按钮
- `theme-switcher`：明亮/暗黑模式切换，支持 localStorage 持久化与系统偏好降级

### Modified Capabilities

（无——当前 specs/ 目录为空，无已有规范需要变更）

## Impact

- **修改文件**：`src/App.tsx`（移除默认内容，引入新组件）、`src/index.css`（Tailwind 基础样式调整）
- **新增文件**：`src/components/HeroSection.tsx`、`src/components/DarkModeToggle.tsx`、`src/hooks/useTheme.ts`、`src/hooks/useParticles.ts`
- **新增依赖**：无（Canvas API 为浏览器原生）
- **影响范围**：仅首页视觉层，不涉及路由、数据、API
