## ADDED Requirements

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
侧边栏 SHALL 展示 Logo/标题与一组导航菜单项，并标记当前活跃项。菜单项 MAY 为静态条目（不触发页面跳转）。

#### Scenario: 菜单项展示
- **WHEN** 侧边栏渲染完成
- **THEN** SHALL 展示 ≥ 4 个菜单项
- **AND** 每项 SHALL 包含图标与文本标签

#### Scenario: 活跃项高亮
- **WHEN** 当前活跃项确定
- **THEN** 该项 SHALL 应用区分于其他项的高亮样式

#### Scenario: 菜单数据为空
- **WHEN** 菜单数据源为空数组
- **THEN** 侧边栏 SHALL 仍渲染 Logo 区
- **AND** 菜单区 SHALL 显示「无菜单项」占位文案而非崩溃

---

### Requirement: 数据统计卡片
Dashboard SHALL 在主内容区顶部展示一组数据统计卡片，每张卡片展示一个学习指标。

#### Scenario: 卡片渲染
- **WHEN** 数据源提供 N 张卡片的数据
- **THEN** SHALL 渲染 N 张卡片
- **AND** 每张卡片 SHALL 显示指标名称、数值、单位

#### Scenario: 趋势指示
- **WHEN** 卡片数据包含同比变化值
- **THEN** SHALL 显示变化数值与方向指示（上升/下降图标或颜色）

#### Scenario: 数值缺失
- **WHEN** 某张卡片的数值为 null 或 undefined
- **THEN** SHALL 显示「—」占位
- **AND** 不 SHALL 渲染趋势指示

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
Dashboard SHALL 展示学习趋势图，支持「周视图」与「月视图」切换。

#### Scenario: 默认周视图
- **WHEN** 趋势图首次渲染
- **THEN** SHALL 默认展示最近 7 天的数据
- **AND** X 轴 SHALL 显示日期标签，Y 轴 SHALL 显示学习时长

#### Scenario: 切换到月视图
- **WHEN** 用户点击「月」切换按钮
- **THEN** 图表 SHALL 重新渲染为最近 30 天的数据
- **AND** 切换状态 SHALL 在按钮上有视觉反馈

#### Scenario: 数据点缺失
- **WHEN** 数据源中某些日期无记录
- **THEN** 图表 SHALL 将该点显示为 0 或空缺
- **AND** 不 SHALL 因数据缺失而抛出错误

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
