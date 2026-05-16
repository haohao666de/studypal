## ADDED Requirements

### Requirement: Section 容器与锚点
项目展示区 SHALL 以一个 `<section id="projects">` 元素呈现，位于 Hero Section 之下、暗色 / 亮色背景沿用既有页面调色板。该 id 是 Hero CTA 与 NavBar「项目」链接的锚点目标。

#### Scenario: 锚点跳转
- **WHEN** 用户点击 Hero Section 的 CTA 按钮或 NavBar 的「项目」链接
- **THEN** 页面平滑滚动到 `#projects` 元素顶部（依赖既有全局 `scroll-behavior: smooth`）

#### Scenario: 文档流位置
- **WHEN** 页面加载完成
- **THEN** Project Section 位于 Hero Section 之下，向下滚动可顺序看到两个区域，无重叠

#### Scenario: 暗色支持
- **WHEN** 用户切换至暗色主题
- **THEN** Project Section 背景、文字、卡片、边框、按钮等全部配色切换为暗色版本，无遗留亮色元素

---

### Requirement: 区块标题
项目展示区 SHALL 在顶部展示一个语义化 `<h2>` 标题（如「项目」/「我的项目」/「项目展示」），字号显著大于卡片内的项目名 `<h3>`。

#### Scenario: 标题渲染
- **WHEN** 页面滚到项目区
- **THEN** 用户首先看到一个清晰可读的区块标题，再向下是卡片网格

---

### Requirement: 至少 4 张项目卡片
项目展示区 SHALL 渲染至少 4 张项目卡片。卡片数据 SHALL 从一个集中数据源（`src/data/projects.ts` 模块）读取。

#### Scenario: 占位卡片数量
- **WHEN** `src/data/projects.ts` 中数据数组长度 ≥ 4
- **THEN** 至少有 4 张卡片渲染在网格中，数据顺序与数组顺序一致

#### Scenario: 数据更新即可重新渲染
- **WHEN** 用户编辑 `src/data/projects.ts` 中的任一项目字段（name / description / github / slug）
- **THEN** 页面热更新后对应卡片立即反映新内容，无需改动 `ProjectsSection` 或 `ProjectCard`

---

### Requirement: 卡片内容
每张项目卡片 SHALL 包含以下 4 个字段：项目截图、项目名称、项目简介、GitHub 链接。

#### Scenario: 截图占位
- **WHEN** 项目数据中尚未指定真实截图资源
- **THEN** 卡片顶部以一个 16:9 比例的渐变色块作为占位，块中央以项目名首字符作为视觉标记

#### Scenario: 项目名渲染
- **WHEN** 卡片渲染
- **THEN** 项目名作为 `<h3>` 标题位于截图下方，字号、字重与卡片整体视觉权衡

#### Scenario: 项目简介渲染
- **WHEN** 卡片渲染
- **THEN** 简介作为 `<p>` 段落位于项目名下方，1–2 句话客观描述项目是什么；超过 2 行时不溢出卡片边界

#### Scenario: GitHub 链接外开新标签
- **WHEN** 用户点击 GitHub 链接
- **THEN** 该链接以新标签页打开（`target="_blank"`），且带 `rel="noopener noreferrer"` 安全属性

#### Scenario: GitHub 占位链接行为
- **WHEN** 项目数据中 `github` 字段是占位 URL（例如 `https://github.com/`）
- **THEN** 点击按钮跳到 GitHub 首页（不报错、不抛 console 警告）

---

### Requirement: 响应式网格布局
项目卡片 SHALL 以网格布局排列，根据视口宽度切换列数。

#### Scenario: 桌面端 2 列
- **WHEN** 用户在 `window.innerWidth ≥ 640px` 的视口访问
- **THEN** 卡片以 2 列网格排列（4 卡片成 2×2），卡片之间有等距间隙（约 24px）

#### Scenario: 移动端单列
- **WHEN** 用户在 `window.innerWidth < 640px` 的视口访问
- **THEN** 卡片以单列排列，每张卡片宽度等于内容容器宽度（减去左右 padding），无横向滚动

---

### Requirement: 悬浮微特效
卡片 SHALL 在鼠标悬浮时以微小幅度做视觉反馈（lift + shadow 加深 + border 微变色），不影响相邻卡片布局。

#### Scenario: 悬浮触发
- **WHEN** 用户鼠标进入卡片范围
- **THEN** 卡片向上位移约 4px（`-translate-y-1`），阴影从 `shadow-sm` 加深为 `shadow-xl`，边框颜色从灰色淡淡变到 violet 系；过渡时长约 200ms

#### Scenario: 悬浮离开
- **WHEN** 鼠标离开卡片范围
- **THEN** 上述视觉变化平滑回归到基线态，过渡时长一致

#### Scenario: 悬浮不影响布局
- **WHEN** 任一卡片处于悬浮态
- **THEN** 网格内其他卡片位置不发生位移，整体页面高度不变，无 layout shift

#### Scenario: 触屏设备无 hover 时
- **WHEN** 用户在不支持 hover 的设备（如手机触屏）访问
- **THEN** 卡片保持基线态，不出现"卡死的 hover 残留"，点击 GitHub 按钮等正常工作

---

### Requirement: 可访问性
项目展示区 SHALL 满足基础可访问性要求：语义化 HTML、键盘可达、屏幕阅读器可识别。

#### Scenario: 卡片语义化
- **WHEN** 屏幕阅读器扫描页面
- **THEN** 每张卡片以 `<article>` 元素呈现，含 `<h3>` 项目名作为可导航标题

#### Scenario: GitHub 链接键盘可达
- **WHEN** 用户用 Tab 键浏览项目区
- **THEN** 焦点能依次落到每张卡片的 GitHub 链接上，焦点态有清晰的 focus ring，可用 Enter 触发链接

#### Scenario: 区块标题在 outline 中可见
- **WHEN** 屏幕阅读器列出页面标题大纲
- **THEN** 区块 `<h2>` 出现在 Hero 之后、卡片项目名 `<h3>` 之前，层级正确（h1 → h2 → h3）
