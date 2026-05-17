## Why

当前站点是纯静态个人品牌站（Hero + About + Projects），无法承载学习场景的核心诉求：跟踪学习进度、维护每日目标、查看长期趋势。本次变更将其重构为 StudyPal 学习 Dashboard，作为后续接入后端与 AI 能力的前端骨架；本变更只产出 UI 与 mock 数据，不接后端、不接 AI、不做认证。

## What Changes

- **BREAKING**：移除首页 Hero/About/Projects 三个 Section，主入口路由直接呈现 Dashboard
- 新增左侧侧边栏导航壳（Logo + 一级菜单项 + 折叠态），桌面端固定，移动端抽屉
- 新增 Dashboard 主区四个面板：
  - 数据统计卡片组（学习总时长、连续打卡、本周完成、待办数量等指标）
  - 每日目标清单（可勾选完成、可显示完成率，状态仅前端内存态，不持久化）
  - AI 建议学习面板（静态展示 mock 推荐内容，无实际 AI 调用）
  - 学习趋势图（周视图 / 月视图切换，mock 时序数据）
- 新增 mock 数据源 `src/data/study/*.ts`，替代当前 `src/data/projects.ts` 的角色
- 复用 `DarkModeToggle`、`useTheme`、Tailwind v4 暗色变体体系
- 保留 `useParticles` hook 与 `HeroSection` 文件暂不删除（暂搁置，后续清理由独立变更处理），但不再被路由引用
- NavBar 顶栏改造或废弃（由侧边栏接管主导航）

## Capabilities

### New Capabilities
- `study-dashboard`: Dashboard 整体布局壳（侧边栏 + 主区 grid）、四大面板（统计卡片、每日目标、AI 建议、趋势图）的展示行为、mock 数据契约、暗色模式适配

### Modified Capabilities
（无——历史 specs 已被清空，本次为全新基线）

## Impact

- **受影响代码**
  - `src/App.tsx`：完全重写为 Dashboard 容器（保留 `DarkModeToggle` 引用）
  - `src/main.tsx`：不变
  - `src/components/HeroSection.tsx`、`AboutSection.tsx`、`ProjectsSection.tsx`、`ProjectCard.tsx`、`NavBar.tsx`：从 `App.tsx` 中解除引用（文件本身暂保留，避免一次性变更范围过大）
  - `src/data/projects.ts`：不再被引用（保留文件，由后续清理变更处理）
  - `src/hooks/useTheme.ts`、`DarkModeToggle.tsx`：复用，不动
  - `src/hooks/useParticles.ts`：不再被引用
- **新增依赖**：图表库（趋势图需要，候选 Recharts 或 visx，design.md 决策）；无路由库（保持单页）
- **样式体系**：继续使用 Tailwind v4 + `.dark` 变体，不引入新的样式方案
- **构建/部署**：`vite build` 与 `gh-pages -d dist` 流程不变；`base: '/my-website/'` 不变
- **首屏性能**：保持 < 2 秒目标；图表库按需引入

## Out-of-Scope（明确不做）

- ❌ 后端 API（任何 fetch / axios / SWR / TanStack Query）
- ❌ AI 功能（任何 LLM 调用、prompt 工程、嵌入式 chat）
- ❌ 用户认证 / 登录态 / 多用户隔离
- ❌ 数据持久化（不写 localStorage、不写 IndexedDB；勾选目标的状态仅在内存中保留，刷新即丢失）
- ❌ 客户端路由（不引入 react-router）
- ❌ 国际化（仅简体中文）
- ❌ 删除旧品牌站组件文件（仅断引用，文件清理另起变更）
- ❌ 移动端深度适配（提供可用断点，但不做手势/抽屉的复杂交互）

## 回滚方案

本次为 BREAKING 重构，回滚策略：

1. **Git 层**：变更全部在 `test-dev` 分支完成。若需回滚，`git revert` 对应合并 commit，或 `git checkout main -- src/` 整目录回退
2. **保留文件**：旧品牌站组件文件本变更不删除，仅断 `App.tsx` 引用——若决定回滚，把 `App.tsx` 恢复为 `<NavBar/> + <HeroSection/> + <AboutSection/> + <ProjectsSection/>` 即可
3. **依赖**：新增的图表库可通过 `npm uninstall` 干净移除，不会污染 lockfile 之外的范围
4. **数据**：mock 数据为新增文件，删除即可，不会影响任何现有数据源
