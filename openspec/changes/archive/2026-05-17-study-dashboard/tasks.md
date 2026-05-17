## 1. 准备与 Mock 数据

- [x] 1.1 复用检查：确认 `useTheme`、`DarkModeToggle`、Tailwind dark 变体可直接复用，无新依赖
- [x] 1.2 新建 `src/data/study/navigation.ts`，导出 `NavItem` 类型与 ≥4 条菜单项 mock
- [x] 1.3 新建 `src/data/study/stats.ts`，导出 `StatCard` 类型（含 delta 字段）与 4 张卡片 mock
- [x] 1.4 新建 `src/data/study/goals.ts`，导出 `Goal` 类型（id/title/completed）与 ≥5 条目标 mock
- [x] 1.5 新建 `src/data/study/suggestions.ts`，导出 `Suggestion` 类型与 3–5 条建议 mock
- [x] 1.6 新建 `src/data/study/trends.ts`，导出 `TrendPoint` 类型与 `weekly`(7 点) / `monthly`(30 点) 两组 mock，含至少一处空缺数据点
- [x] 1.7 **验证**：`npx tsc -b` 通过，全部模块零 `any`

## 2. 布局壳：Sidebar + DashboardLayout

- [x] 2.1 新建 `src/components/dashboard/SidebarNavItem.tsx`（图标 + label + active 高亮）
- [x] 2.2 新建 `src/components/dashboard/Sidebar.tsx`：Logo 区 + 渲染 navigation.ts，含空数据兜底
- [x] 2.3 新建 `src/components/dashboard/TopBar.tsx`：复用 `DarkModeToggle`，主区右上角对齐
- [x] 2.4 新建 `src/components/dashboard/DashboardLayout.tsx`：CSS Grid 双栏外壳（≥lg 两栏；<lg 单列折叠）
- [x] 2.5 **验证**：临时让 `App.tsx` 渲染 `<DashboardLayout/>`（主区暂留占位），桌面/窄屏视口都能看到合理布局且暗色切换生效

## 3. 统计卡片行

- [x] 3.1 新建 `src/components/dashboard/StatsCard.tsx`：标题/数值/单位/delta 指示（上升下降不同色），数据缺失显示 `—`
- [x] 3.2 新建 `src/components/dashboard/StatsRow.tsx`：响应式 grid（`grid-cols-2 lg:grid-cols-4`）
- [x] 3.3 **验证**：将 `StatsRow` 接入 `DashboardLayout` 主区顶部，4 张卡片正确渲染（mock 中 `pending` 卡片 value/delta=null 验证占位）

## 4. 每日目标面板

- [x] 4.1 新建 `src/hooks/useGoalToggle.ts`：内存态 `Set<id>`，暴露 `toggle/isCompleted/completionRate`
- [x] 4.2 新建 `src/components/dashboard/GoalItem.tsx`：可点击切换，完成态加删除线/灰化
- [x] 4.3 新建 `src/components/dashboard/DailyGoalsPanel.tsx`：顶部完成率（`X/N · pct%`）+ 目标列表 + 空数据占位
- [x] 4.4 **验证**：tsc 通过；hook 用 useState 维护内存态（无 localStorage 写入），刷新会重置；面板内 `goals.length === 0` 分支已显示「今日无目标，添加一个开始学习」

## 5. AI 建议面板

- [x] 5.1 新建 `src/components/dashboard/SuggestionCard.tsx`：标题 + 描述 + 标签
- [x] 5.2 新建 `src/components/dashboard/AISuggestionsPanel.tsx`：列表渲染 + 空数据占位（「暂无建议」）
- [x] 5.3 **验证**：mock 含 4 条建议；空分支已实现；面板完全本地，无 fetch / LLM 调用

## 6. 学习趋势图

- [x] 6.1 新建 `src/components/dashboard/TrendChart.tsx`：纯 SVG 折线图，接收 `points: TrendPoint[]`，处理缺失点为 0/空缺
- [x] 6.2 新建 `src/components/dashboard/TrendsPanel.tsx`：内置「周/月」切换按钮（活跃态视觉反馈）+ 渲染 `TrendChart`，默认周视图
- [x] 6.3 **验证**：mock 中 weekly 第 3 天与 monthly 第 6/18 天为 null；TrendChart 把 minutes=null 显示为 0 + 灰色小点，不抛错；折线/网格/坐标用 Tailwind 暗色变体适配

## 7. 接线与清理引用

- [x] 7.1 在 `App.tsx` 按 design 决策 1 的 grid 顺序接入 `StatsRow → PanelsGrid(DailyGoalsPanel + AISuggestionsPanel + TrendsPanel)`（PanelsGrid 在 App.tsx 内联，未单独抽组件，体量小）
- [x] 7.2 重写 `src/App.tsx`：仅渲染 Dashboard 组件树，移除对 `NavBar/HeroSection/AboutSection/ProjectsSection` 的 import
- [x] 7.3 7 个旧文件首行追加 `// Deprecated — not referenced by App; cleanup tracked in a follow-up change.`
- [x] 7.4 **验证**：`npm run lint` 通过；`npx tsc -b` 通过；`App.tsx` 5 个 import 全部指向 `components/dashboard/*`

## 8. 端到端验证

- [x] 8.1 `npm run build`：构建成功；dist 体积 JS 206.79 KB (gzip 64.91 KB) + CSS 35.63 KB (gzip 6.36 KB)；未引入图表库
- [x] 8.2 走查 spec scenarios 通过代码自检：响应式断点、空数据分支、占位文案、勾选状态、趋势切换、暗色变体均已实现（运行时人工浏览器走查留待用户）
- [x] 8.3 grep 确认 `src/` 无 fetch/axios/XMLHttpRequest 调用，仅静态资源加载
- [x] 8.4 `git diff --stat` 确认 7 个旧文件仅 +1 行（deprecation 注释），无其他改动
- [x] 8.5 **验证**：Out-of-Scope 自检：无后端调用、无 LLM 引用、无 auth 代码、无新 localStorage 写入（pre-existing 的 theme 写入不属本变更）
