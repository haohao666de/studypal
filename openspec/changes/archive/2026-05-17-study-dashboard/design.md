## Context

当前代码库是纯静态品牌站（详见 proposal「Why」与 currentDate 时点的 `src/` 结构）。本次重构在保留以下设施的前提下重铸主页面：
- `DarkModeToggle` + `useTheme` + Tailwind v4 `.dark` 变体（暗色模式体系）
- Vite + TypeScript + ESLint 构建链
- GitHub Pages 部署流程（`base: '/my-website/'`，`gh-pages -d dist`）

约束总览：
- 无后端、无网络请求、无持久化（来自 out-of-scope）
- 无路由库（保持单页）
- 首屏 < 2 秒
- 组件 PascalCase，API 端点 kebab-case（本变更不涉及 API），数据库表 snake_case（不涉及）

## Goals / Non-Goals

**Goals**:
- 建立 Dashboard 布局骨架（侧边栏 + 主区四面板），为后续接入真实数据/AI 留好接缝
- 数据消费契约清晰：mock 数据模块导出的类型即为未来 API 响应的契约草稿
- 复用率最大化：暗色主题、图标方案、Tailwind token 全部沿用
- 引入零额外重量级依赖（趋势图用 inline SVG，不引图表库）

**Non-Goals**:
- 不做客户端路由（侧边栏菜单本期不切换页面）
- 不做用户输入持久化（勾选状态仅在内存）
- 不做删除旧组件文件（仅断 App.tsx 引用，文件清理另起变更）
- 不做移动端手势/抽屉交互（仅响应式断点折叠）

## Decisions

### 决策 1：组件层级与目录结构

```
src/
├── App.tsx                            ◀── 重写为 <DashboardLayout/> 单节点
├── main.tsx                           (不变)
├── index.css                          (不变)
├── components/
│   ├── DarkModeToggle.tsx             (复用)
│   ├── dashboard/                     ◀── 新增子目录
│   │   ├── DashboardLayout.tsx        外壳：sidebar + main grid
│   │   ├── Sidebar.tsx                左侧导航壳
│   │   ├── SidebarNavItem.tsx         单条菜单项
│   │   ├── TopBar.tsx                 主区顶部条（含 DarkModeToggle）
│   │   ├── StatsRow.tsx               卡片行容器
│   │   ├── StatsCard.tsx              单张统计卡片
│   │   ├── DailyGoalsPanel.tsx        每日目标面板
│   │   ├── GoalItem.tsx               单条目标项
│   │   ├── AISuggestionsPanel.tsx     AI 建议面板
│   │   ├── SuggestionCard.tsx         单条建议
│   │   ├── TrendsPanel.tsx            趋势图面板（含视图切换）
│   │   └── TrendChart.tsx             SVG 折线图
│   ├── NavBar.tsx, HeroSection.tsx, AboutSection.tsx,
│   ├── ProjectsSection.tsx, ProjectCard.tsx
│   │                                  (保留文件，不再被 App 引用)
├── hooks/
│   ├── useTheme.ts                    (复用)
│   ├── useParticles.ts                (保留，不再被引用)
│   └── useGoalToggle.ts               ◀── 新增，封装目标勾选的内存状态
├── data/
│   ├── projects.ts                    (保留，不再被引用)
│   └── study/                         ◀── 新增子目录
│       ├── navigation.ts              侧边栏菜单 mock
│       ├── stats.ts                   统计卡片 mock
│       ├── goals.ts                   每日目标 mock
│       ├── suggestions.ts             AI 建议 mock
│       └── trends.ts                  趋势 mock（周 7 点 + 月 30 点）
```

组件依赖图：

```
App
└── DashboardLayout
    ├── Sidebar
    │   ├── (Logo 区，纯 JSX 内联)
    │   └── SidebarNavItem × N  ← navigation.ts
    └── Main
        ├── TopBar
        │   └── DarkModeToggle (复用)
        ├── StatsRow
        │   └── StatsCard × N   ← stats.ts
        └── PanelsGrid (CSS grid，2 列 / 窄屏单列)
            ├── DailyGoalsPanel
            │   ├── useGoalToggle()  ← goals.ts
            │   └── GoalItem × N
            ├── AISuggestionsPanel
            │   └── SuggestionCard × N  ← suggestions.ts
            └── TrendsPanel
                ├── ViewToggle (内联)
                └── TrendChart  ← trends.ts
```

**理由**：按"业务域 / 子目录"组织（`components/dashboard/`、`data/study/`），与 CLAUDE.md 中的命名一致性规则对齐；旧组件不动避免一次性变更范围爆炸。

---

### 决策 2：趋势图实现——inline SVG，不引入 Recharts

**选项对比**：

| 方案        | 体积              | 实现成本 | 后续替换难度  |
|-------------|------------------|----------|---------------|
| Recharts    | +95KB gzipped    | 低       | 中            |
| visx        | +模块化 ~50KB+   | 中       | 中            |
| Chart.js    | +60KB + react-chartjs-2 | 中 | 中            |
| **inline SVG** | **+0 KB**     | **中**   | **低**        |

**选择 inline SVG**。理由：
- 趋势图需求简单（7–30 点折线 + 网格 + 坐标轴）
- 首屏 < 2 秒约束下，省 ~95KB 第三方代码值得
- 抽象为 `<TrendChart points={…} viewMode="week"/>` 组件，未来若需复杂交互（缩放、tooltip）可平替为 Recharts，组件接口不变

**实现要点**：使用 `<svg viewBox="0 0 W H">` + 计算 polyline points + 网格线 + 端点圆 + 暗色模式通过 `stroke-current` + Tailwind class 适配。

---

### 决策 3：每日目标的内存态——自定义 hook `useGoalToggle`

**问题**：勾选状态需要在组件树多处读写，但 out-of-scope 禁止持久化。

**方案**：在 `useGoalToggle.ts` 中用 `useState` 维护 `Set<goalId>`，暴露 `toggle(id)` 与 `isCompleted(id)`、`completionRate`。`DailyGoalsPanel` 在最顶层调用一次，向 `GoalItem` 传 props。

**为什么不用 Context**：仅在一个面板内使用，跨组件树深度浅，Context 过度设计。

**为什么不用 Zustand/Jotai**：单一短暂状态，引入状态库不合理。

---

### 决策 4：响应式布局——CSS Grid + Tailwind 断点

- 主区使用 `grid grid-cols-1 lg:grid-cols-2 gap-6`
- 侧边栏：`lg:w-64 lg:fixed lg:inset-y-0`；< lg 折叠为顶部条或图标态
- 统计卡片：`grid grid-cols-2 lg:grid-cols-4`
- 不引入 CSS-in-JS 或单独的 layout 库

---

### 决策 5：图标方案——SVG 内联，不引入图标库

复用现有模式（`DarkModeToggle.tsx`、`ProjectCard.tsx` 中的 GitHubIcon 都是内联 SVG）。每个图标作为局部函数组件存在文件内或共享在 `components/dashboard/icons.tsx`。

**理由**：避免引入 lucide-react / heroicons（各 ~10–50KB），与决策 2 同一逻辑。如后续图标数量超过 ~15 个再评估引入。

---

### 决策 6：旧组件清理策略——延后

`HeroSection.tsx`、`AboutSection.tsx`、`ProjectsSection.tsx`、`ProjectCard.tsx`、`NavBar.tsx`、`useParticles.ts`、`data/projects.ts` 在本变更**只断引用、不删除**。

**理由**：
- 降低单次变更的 review 成本
- 若需回滚 Dashboard，旧文件可直接复用，减少 git 操作
- 清理动作放进后续独立 change（如 `legacy-cleanup`），让本变更专注 Dashboard 落地

---

### 决策 7：暗色模式——继续复用现有体系

零新增配置。所有新组件用 Tailwind 的 `dark:` 前缀编写，与现有组件同体系。

---

### 决策 8：API 端点规范

本变更范围内**不涉及任何 API 端点**（out-of-scope: 后端 API）。`src/data/study/*.ts` 导出的 TypeScript 类型可视为未来 API 响应契约的草稿，但本变更不冻结这些类型。

## Risks / Trade-offs

- **[风险] 一次性删 3 个主 Section 后，主页观感巨变** → 通过保留旧文件 + 完善 README 截图，方便对比/回滚
- **[风险] inline SVG 趋势图后续可能不够用** → 已抽象组件边界，替换为 Recharts 仅改 `TrendChart.tsx` 内部
- **[风险] 移动端体验粗糙（侧边栏折叠简化处理）** → 在 Non-Goals 中明确；后续独立变更深度优化
- **[风险] 旧组件文件留在仓库会让新人困惑** → tasks.md 中加文档化任务：在 `legacy-cleanup` 变更未完成前，在文件顶部加注释「Deprecated — not referenced by App」
- **[权衡] 不引入路由意味着侧边栏菜单项是"装饰性"的** → 接受，因仍处 MVP 阶段；引入路由放到后续 `client-routing` 变更
- **[权衡] 选择 inline SVG 增加开发时间但降低 bundle 体积** → 在首屏 < 2 秒约束下，倾向体积优先

## Migration Plan

**部署**：
1. 在 `test-dev` 分支完成全部 task
2. 本地 `npm run build` 验证 dist 产物 < 既定体积上限（参考：当前 build 产物约 200KB）
3. 本地 `npm run preview` 走查所有 spec 场景
4. 合并到 main 后 `npm run deploy` 推送到 GitHub Pages

**回滚**（与 proposal 一致）：
1. `git revert <merge-commit>` 回退主分支
2. 或者：恢复 `App.tsx` 为旧版（旧组件文件本变更未删除，可直接重用）
3. 新增依赖（若任何）通过 `npm uninstall` 移除

## Open Questions

- **菜单项是否需要点击响应？** 当前 spec 描述为静态条目；如果希望点击后用纯前端方式跳转到对应锚点/面板高亮，需要追加一条 scenario。倾向保持静态，等 `client-routing` 变更引入路由再做。
- **统计卡片同比变化数据从哪里来？** 当前 mock 数据中包含 `delta` 字段；待 API 接入后再确认计算口径。
- **趋势图是否需要 tooltip？** Spec 未要求，本变更不实现，保留 Open Question 给未来。
