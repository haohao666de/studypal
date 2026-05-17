# study-dashboard Specification

## Purpose
TBD - created by archiving change study-dashboard. Update Purpose after archive.
## Requirements
### Requirement: Dashboard 整体布局
应用根路由 SHALL 渲染由左侧侧边栏与右侧主内容区组成的两栏 Dashboard 布局，主内容区 SHALL 容纳统计卡片、每日目标、AI 建议、趋势图四个面板。

#### Scenario: 桌面端首屏渲染
- **WHEN** 用户在 ≥ 1024px 视口加载根路由
- **THEN** 页面 SHALL 显示固定在左侧的侧边栏（宽度 240–280px）
- **AND** 主内容区 SHALL 显示四个面板，按 grid 排列且互不重叠

#### Scenario: 窄屏视口
- **WHEN** 视口宽度 < 768px
- **THEN** 侧边栏 SHALL 折叠为图标态或顶部条
- **AND** 主内容区面板 SHALL 单列堆叠

#### Scenario: 暗色模式切换
- **WHEN** 用户点击 DarkModeToggle 切换主题
- **THEN** 侧边栏与所有面板 SHALL 立即应用对应主题样式
- **AND** 不 SHALL 出现样式闪烁或未适配的元素

---

### Requirement: 左侧导航栏
侧边栏 SHALL 展示 Logo/标题与一组 **3** 个导航菜单项，按固定顺序排列：**学习数据 / AI 对话建议 / 学习目标**。每个菜单项 SHALL 是可跳转链接（`react-router` 的 `NavLink`），分别指向 `/`、`/chat`、`/goals`。当前路由匹配的菜单项 SHALL 应用高亮样式。

#### Scenario: 菜单项展示与顺序
- **WHEN** 侧边栏渲染完成
- **THEN** SHALL 按从上到下顺序展示 3 个菜单项：「学习数据」「AI 对话建议」「学习目标」
- **AND** 每项 SHALL 包含图标与文本标签
- **AND** 每项 `<a>` / `NavLink` SHALL 含正确的 `href`/`to` 属性

#### Scenario: 当前路由高亮
- **GIVEN** 当前 URL 为 `/`
- **WHEN** 侧边栏渲染
- **THEN** 「学习数据」项 SHALL 应用高亮样式（区分于其他两项）
- **AND** 其他两项 SHALL NOT 高亮

#### Scenario: 点击跳转不刷新
- **GIVEN** 用户当前在 `/`
- **WHEN** 用户点击「AI 对话建议」
- **THEN** URL SHALL 变为 `/chat`
- **AND** 浏览器 SHALL NOT 触发整页刷新

#### Scenario: 菜单数据为空（错误场景）
- **WHEN** `src/data/study/navigation.ts` 导出的数组为空
- **THEN** 侧边栏 SHALL 仍渲染 Logo 区与用户区
- **AND** 菜单区 SHALL 显示「无菜单项」占位文案而非崩溃

---

### Requirement: 数据统计卡片
Dashboard SHALL 在主内容区顶部展示一组数据统计卡片，每张卡片展示一个学习指标。数据 SHALL 由 `GET /api/analytics/stats` 提供；当 API 不可达时 SHALL 降级到 `src/data/study/stats.ts` 的 fallback mock 数据并在卡片上方显示「使用离线数据」提示。

#### Scenario: API 数据正常加载
- **GIVEN** 已登录用户，且 `/api/analytics/stats` 返回 4 张卡片
- **WHEN** Dashboard 渲染 StatsCards
- **THEN** SHALL 显示 4 张卡片，每张含指标名称、数值、单位
- **AND** 当 `trend` 字段存在时 SHALL 显示变化数值与方向指示

#### Scenario: 数值缺失
- **WHEN** 某张卡片的 `value` 为 null 或 undefined
- **THEN** SHALL 显示「—」占位
- **AND** 不 SHALL 渲染趋势指示

#### Scenario: API 失败降级
- **GIVEN** `/api/analytics/stats` 返回 5xx 或网络错误
- **WHEN** StatsCards 渲染
- **THEN** SHALL 显示 mock 数据卡片
- **AND** SHALL 在卡片区上方显示「使用离线数据」标识

#### Scenario: 加载中状态
- **GIVEN** API 请求正在进行
- **WHEN** StatsCards 渲染
- **THEN** SHALL 显示 4 张骨架屏卡片
- **AND** SHALL NOT 显示「—」占位（区别于"数据为 null"）

---

### Requirement: 每日目标清单
Dashboard SHALL 展示当日目标清单，用户 SHALL 能勾选/取消勾选每一项，清单顶部 SHALL 显示完成率。勾选状态 SHALL 仅在内存中保留。

#### Scenario: 初始渲染
- **WHEN** 数据源提供 N 个目标
- **THEN** SHALL 渲染 N 个可勾选项
- **AND** 完成率 SHALL 显示为「已完成数 / 总数」与百分比

#### Scenario: 用户勾选目标
- **WHEN** 用户点击某个未完成目标的勾选框
- **THEN** 该项 SHALL 立即标记为完成（含删除线或灰化）
- **AND** 完成率数值 SHALL 同步更新

#### Scenario: 刷新后状态重置
- **WHEN** 用户勾选若干目标后刷新页面
- **THEN** 所有目标 SHALL 恢复到数据源中的初始 completed 状态

#### Scenario: 空清单
- **WHEN** 数据源返回 0 个目标
- **THEN** 面板 SHALL 显示「今日无目标，添加一个开始学习」占位文案
- **AND** 不 SHALL 渲染完成率数字

---

### Requirement: AI 建议学习面板
Dashboard SHALL 展示 AI 建议学习面板，内容由本地数据驱动；面板 SHALL NOT 发起任何网络请求。

#### Scenario: 建议列表渲染
- **WHEN** 数据源提供 3–5 条建议
- **THEN** SHALL 渲染全部建议
- **AND** 每条 SHALL 含标题、简短描述、关联标签

#### Scenario: 建议为空
- **WHEN** 数据源返回空列表
- **THEN** SHALL 显示「暂无建议」占位
- **AND** 不 SHALL 显示加载中或错误状态

---

### Requirement: 学习趋势图
Dashboard SHALL 展示学习趋势图，支持「周视图」与「月视图」切换。数据 SHALL 由 `GET /api/analytics/trends?range=week|month` 提供；切换视图 SHALL 重新发起请求。

#### Scenario: 默认周视图
- **WHEN** 趋势图首次渲染
- **THEN** SHALL 默认请求 `/api/analytics/trends?range=week`
- **AND** X 轴 SHALL 显示 7 个日期标签，Y 轴 SHALL 显示学习时长（小时）

#### Scenario: 切换到月视图
- **WHEN** 用户点击「月」切换按钮
- **THEN** 图表 SHALL 重新请求 `range=month` 并渲染最近 30 天
- **AND** 切换状态 SHALL 在按钮上有视觉反馈

#### Scenario: 数据点缺失（API 已补 0）
- **WHEN** API 返回的 `points` 数组含 `duration_seconds=0` 的点
- **THEN** 图表 SHALL 在该日期渲染为 0 高度柱（或空缺）
- **AND** 不 SHALL 因 0 值跳过日期标签

#### Scenario: API 失败
- **GIVEN** `/api/analytics/trends` 返回错误
- **WHEN** 趋势图渲染
- **THEN** SHALL 显示「趋势数据加载失败，重试」错误占位
- **AND** 提供重试按钮

---

### Requirement: Mock 数据契约
Dashboard 的所有数据 SHALL 来自 `src/data/study/` 下的 TypeScript 模块；模块导出的数据结构 SHALL 用显式 TypeScript 类型声明。

#### Scenario: 模块组织
- **WHEN** 检查 `src/data/study/` 目录
- **THEN** SHALL 至少包含 `stats.ts`、`goals.ts`、`suggestions.ts`、`trends.ts`、`navigation.ts`
- **AND** 每个模块 SHALL 同时导出数据与对应类型

#### Scenario: 类型完整性
- **WHEN** 执行 `tsc -b`
- **THEN** 全部 mock 数据与消费组件 SHALL 通过类型检查
- **AND** 不 SHALL 出现 `any` 类型

### Requirement: 顶部条用户身份展示
Dashboard 主区顶部条 SHALL 展示当前登录用户的身份信息（邮箱与头像），并提供登出入口。本变更前的占位文案（如"概览"）SHALL 被替换为用户邮箱或基于 user 数据的标题。

#### Scenario: 已登录用户首屏渲染
- **GIVEN** 用户已登录且 `GET /api/me` 返回了 user 对象
- **WHEN** Dashboard 顶部条渲染
- **THEN** SHALL 显示用户邮箱（或邮箱本地部分）
- **AND** SHALL 显示头像（avatar_url 存在时为图片，否则为邮箱首字母 fallback）
- **AND** SHALL 包含可点击的"登出"控件

#### Scenario: 用户数据加载中
- **GIVEN** AuthContext 处于 loading 状态
- **WHEN** Dashboard 顶部条渲染
- **THEN** SHALL 显示加载占位（骨架屏或灰色块）
- **AND** SHALL NOT 显示空字符串导致的布局抖动

#### Scenario: 触发登出
- **WHEN** 用户点击顶部条登出控件
- **THEN** 应用 SHALL 清空本地 token
- **AND** URL SHALL 跳转到 `/login`

---

### Requirement: 侧边栏用户区
侧边栏底部 SHALL 包含一个用户区，展示当前登录用户的最简身份摘要（如邮箱），并保留独立的登出链接。该区域 SHALL NOT 影响原有菜单项的展示。

#### Scenario: 用户区渲染
- **GIVEN** 用户已登录
- **WHEN** 侧边栏渲染
- **THEN** SHALL 在底部显示用户邮箱或邮箱缩写
- **AND** SHALL 保留原有菜单项不变

#### Scenario: 用户未加载完成
- **GIVEN** AuthContext.loading 为 true
- **WHEN** 侧边栏渲染
- **THEN** 用户区 SHALL 显示占位
- **AND** 菜单项 SHALL 正常渲染（不依赖用户态）

---

### Requirement: 学习日历面板
Dashboard SHALL 展示一个 GitHub 风格学习日历热力图面板（StudyCalendar），渲染最近 12 周（84 天）的每日学习强度。数据 SHALL 由 `GET /api/analytics/calendar` 提供。

#### Scenario: 默认渲染
- **WHEN** Dashboard 首次加载完成
- **THEN** SHALL 渲染 12 行 × 7 列的色块网格（共 84 格）
- **AND** 每格颜色 SHALL 由 API 返回的 `intensity` 值（0-4）决定
- **AND** 暗色模式下 SHALL 使用对应的暗色调色板

#### Scenario: hover 显示当日详情
- **WHEN** 鼠标 hover 某个色块
- **THEN** SHALL 显示 tooltip 含日期与学习时长（如「2026-05-15 · 1h 20min」）
- **AND** tooltip SHALL 不遮挡当前色块

#### Scenario: 数据为空
- **GIVEN** API 返回全 0 的 84 个点
- **WHEN** StudyCalendar 渲染
- **THEN** SHALL 仍渲染 84 个色块（最浅档颜色）
- **AND** SHALL NOT 显示「无数据」空状态

#### Scenario: API 失败
- **GIVEN** `/api/analytics/calendar` 返回错误
- **WHEN** StudyCalendar 渲染
- **THEN** SHALL 显示「日历加载失败」占位
- **AND** SHALL NOT 影响其他面板渲染

---

### Requirement: 成就系统面板
Dashboard SHALL 展示一个成就清单面板（AchievementsPanel），列出全部成就（含未解锁），数据由 `GET /api/analytics/achievements` 提供。已解锁项 SHALL 应用高亮样式，未解锁项 SHALL 显示进度条。

#### Scenario: 已解锁与未解锁混合
- **GIVEN** API 返回 5 个成就，其中 2 个 `unlocked=true`
- **WHEN** 面板渲染
- **THEN** SHALL 展示 5 个成就卡片
- **AND** 2 个已解锁卡片 SHALL 显示彩色图标与「已解锁 · YYYY-MM-DD」时间戳
- **AND** 3 个未解锁卡片 SHALL 显示灰度图标与进度条（如「3/7」）

#### Scenario: 卡片排序
- **WHEN** 面板渲染
- **THEN** 已解锁卡片 SHALL 排在未解锁之前
- **AND** 同组内 SHALL 按 API 返回顺序（即 `display_order`）排列

#### Scenario: 空清单
- **GIVEN** API 返回 `items` 为空数组
- **WHEN** 面板渲染
- **THEN** SHALL 显示「即将开放更多成就」占位文案
- **AND** SHALL NOT 抛出错误

#### Scenario: API 失败
- **GIVEN** `/api/analytics/achievements` 返回 5xx
- **WHEN** AchievementsPanel 渲染
- **THEN** SHALL 显示「成就加载失败」错误占位与重试按钮
- **AND** SHALL NOT 影响 Dashboard 其他面板

---

### Requirement: 学习目标页占位路由
应用 SHALL 在 `/goals` 路由暴露一个占位 Goals 页面，受 ProtectedRoute 保护。本变更仅提供路由与最小占位 UI；具体功能由后续变更补充。

#### Scenario: 已登录访问
- **GIVEN** 用户已登录
- **WHEN** 用户访问 `/goals`
- **THEN** 路由 SHALL 渲染 Goals 页面骨架（含页面标题「学习目标」与「即将到来」占位说明）
- **AND** Sidebar 中「学习目标」项 SHALL 高亮

#### Scenario: 未登录访问
- **GIVEN** localStorage 无 access_token
- **WHEN** 用户访问 `/goals`
- **THEN** URL SHALL 被重定向到 `/login`（复用 auth-frontend 的 ProtectedRoute）
