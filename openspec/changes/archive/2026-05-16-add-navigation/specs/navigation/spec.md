## ADDED Requirements

### Requirement: 固定顶部布局
导航条 SHALL 以 `position: fixed` 固定在视口顶部，跨所有 section 持续可见，不参与文档流，不挤占其他 section 的高度。

#### Scenario: 页面加载即可见
- **WHEN** 用户首次加载页面
- **THEN** 导航条出现在视口顶部，左侧为品牌区、右侧为链接区与主题切换按钮，且 Hero Section 的高度仍等于视口高度（不因导航条出现而压缩）

#### Scenario: 滚动过程持续可见
- **WHEN** 用户向下滚动页面任意距离
- **THEN** 导航条始终位于视口顶部，不随页面内容滚动消失

#### Scenario: 视口宽度极小
- **WHEN** 用户在宽度 `< 375px` 的窗口访问
- **THEN** 导航条仍贴顶展示，品牌区与三个中文链接（首页/项目/联系我）并排呈现，无横向滚动条，无元素溢出

---

### Requirement: 品牌区
导航条左侧 SHALL 展示站点品牌标识（文字形式的姓名或 logo），可点击，点击后平滑滚动至 Hero Section 顶部。

#### Scenario: 品牌区点击回顶
- **WHEN** 用户点击导航条左侧的品牌文字
- **THEN** 页面平滑滚动至 Hero Section（`#hero` 锚点）顶部，URL 片段更新为 `#hero`

#### Scenario: 品牌区可视层级
- **WHEN** 导航条以任意背景态显示
- **THEN** 品牌文字始终清晰可读，对比度足以辨识

---

### Requirement: 锚点导航链接
导航条右侧 SHALL 渲染三个锚点链接：「首页」→ `#hero`、「项目」→ `#projects`、「联系我」→ `#contact`。点击后依赖全局 `scroll-behavior: smooth` 实现平滑滚动。

#### Scenario: 锚点存在时跳转
- **WHEN** 用户点击「首页」链接（`#hero` 存在）
- **THEN** 页面平滑滚动至 Hero Section 顶部

#### Scenario: 锚点不存在时无副作用
- **WHEN** 用户点击「项目」或「联系我」，而页面当前不存在 `#projects` 或 `#contact` 元素
- **THEN** URL 片段更新但页面不滚动、不刷新、不报错（浏览器原生降级行为）

#### Scenario: 键盘可访问
- **WHEN** 用户使用 Tab 键聚焦到任一链接
- **THEN** 链接显示可见的 focus ring（focus-visible 样式），可用 Enter 触发跳转

---

### Requirement: 滚动态毛玻璃背景
导航条 SHALL 根据页面纵向滚动距离呈现两种背景态：未滚动时透明，滚动超过阈值后呈半透明 + backdrop-blur 毛玻璃效果。

#### Scenario: 页面顶部透明态
- **WHEN** 页面 `window.scrollY ≤ 24px`
- **THEN** 导航条背景透明，无 backdrop-blur，无底部边框，Hero 背景（渐变 + 粒子）在导航条区域内可见

#### Scenario: 滚动后毛玻璃态
- **WHEN** 页面 `window.scrollY > 24px`
- **THEN** 导航条背景切换为半透明色（亮色 `bg-white/60`、暗色 `bg-slate-900/60`）+ `backdrop-blur-md`（约 12px 模糊），并显示底部 1px 半透明边框

#### Scenario: 滚动方向往返切换
- **WHEN** 用户先向下滚动过 24px，再向上回到 0
- **THEN** 导航条背景从透明 → 毛玻璃 → 透明完整切换两次，无残留态、无视觉抖动

#### Scenario: 不支持 backdrop-filter 时降级
- **WHEN** 浏览器不支持 `backdrop-filter`
- **THEN** 滚动后背景仍显示半透明色块（无模糊），文字与链接仍可辨识，无 JS 报错

---

### Requirement: 暗色主题支持
导航条 SHALL 通过现有 `<html>.dark` class 自动切换亮 / 暗两套配色（背景色、文字色、边框色），无需任何额外 JS 监听。

#### Scenario: 切换至暗色
- **WHEN** 用户切换主题至暗色（`<html>` 添加 `dark` class）
- **THEN** 导航条文字、链接、背景、边框立即切换为暗色对应配色，scrolled 态使用 `bg-slate-900/60`

#### Scenario: 切换至亮色
- **WHEN** 用户切换主题至亮色（`<html>` 移除 `dark` class）
- **THEN** 导航条所有配色切换为亮色版本，scrolled 态使用 `bg-white/60`

---

### Requirement: 主题切换按钮整合
导航条 SHALL 在右侧链接区末尾包含 `DarkModeToggle` 组件，使所有顶部 UI 元素集中于导航条内。

#### Scenario: Toggle 位置
- **WHEN** 用户访问任意视口宽度
- **THEN** `DarkModeToggle` 按钮显示在导航条右侧三个链接之后

#### Scenario: Toggle 功能不变
- **WHEN** 用户点击导航条内的 Toggle 按钮
- **THEN** 主题切换、图标更新、localStorage 持久化等所有现有行为完全一致（沿用既有 `useTheme`/`DarkModeToggle` 实现）

---

### Requirement: 卸载清理
`NavBar` 组件 SHALL 在卸载时移除 `scroll` 事件监听器，不留下悬挂引用。

#### Scenario: 组件卸载
- **WHEN** `NavBar` 组件被卸载（HMR 或路由切换）
- **THEN** `window` 上不再有该组件挂的 `scroll` 监听器，后续滚动不会触发已卸载组件的状态更新（无 React 警告）
