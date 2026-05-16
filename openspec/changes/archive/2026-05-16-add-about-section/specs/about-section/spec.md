## ADDED Requirements

### Requirement: Section 容器与位置
关于我区 SHALL 以一个 `<section id="about">` 元素呈现，**位于 Hero Section 与 Projects Section 之间**，背景色亮色 `bg-white`、暗色 `bg-slate-950`，与 Projects 形成"白 / 灰 / 白"或"暗 / 暗"的微对比节奏。

#### Scenario: 文档流位置
- **WHEN** 页面加载完成
- **THEN** AboutSection 位于 HeroSection 与 ProjectsSection 之间，顺序滚动可依次看到三个区域，无重叠

#### Scenario: 暗色支持
- **WHEN** 用户切换至暗色主题
- **THEN** AboutSection 背景、文字、占位渐变块、品牌标签全部切换为暗色版本

---

### Requirement: 区块标题
关于我区 SHALL 在顶部展示一个语义化 `<h2>` 标题（如「关于我」），可选副标题 `<p>`。

#### Scenario: 标题渲染
- **WHEN** 页面滚到该区
- **THEN** 用户首先看到 `<h2>` 区块标题，下方可选小副标题，再下方是两列内容

#### Scenario: 与其他区块的字号对齐
- **WHEN** 解析整页
- **THEN** AboutSection `<h2>` 的字号与 ProjectsSection `<h2>` 字号一致（视觉节奏对称）

---

### Requirement: 双列布局
关于我区 SHALL 在桌面端（`window.innerWidth ≥ 1024px`）以两列 grid 排列：左列照片占位、右列 3 段简介；在移动 / 平板（`< 1024px`）单列堆叠：照片在上、简介在下。

#### Scenario: 桌面端两列
- **WHEN** 用户在 `≥ 1024px` 视口访问
- **THEN** 照片占位与简介并排两列，等宽，列间隙 ~40-64px（`gap-10 lg:gap-16`）

#### Scenario: 移动 / 平板单列
- **WHEN** 用户在 `< 1024px` 视口访问
- **THEN** 照片在上、简介在下，单列堆叠，无横向滚动

#### Scenario: 品牌标签位置不参与双列
- **WHEN** 任意视口宽度
- **THEN** 品牌标签始终位于两列内容之下，整宽居中，**不参与** grid 分列

---

### Requirement: 照片占位
关于我区 SHALL 在左列（移动端为上方）渲染本人头像占位元素，使用 4:5（portrait）比例的渐变色块，中央以 placeholder 首字母作为视觉标记。

#### Scenario: 占位渲染
- **WHEN** 项目尚未上传真实照片资源
- **THEN** 左列渲染一个 `aspect-[4/5]` 比例的渐变 `<div>`，渐变色与 ProjectCard 占位策略保持一致（`from-violet-200 to-sky-200`，暗色对应），块中央显示一个 `text-7xl` 字号的首字母（如"你"）

#### Scenario: 占位不进入无障碍树
- **WHEN** 屏幕阅读器扫描页面
- **THEN** 该占位 `<div>` 带 `aria-hidden="true"` 或 `role="img"` + 占位 `aria-label`，且首字母不被读作内容噪音

#### Scenario: 真照片替换的预期
- **WHEN** 未来用户用 `<img loading="lazy" src="..." alt="...">` 替换占位 `<div>`
- **THEN** 替换为一文件改动；占位 div 的 `aria-hidden` 应同时移除（由 alt 承担描述）

---

### Requirement: 三段简介
关于我区 SHALL 在右列（移动端为下方）渲染 3 段独立的 `<p>` 简介文字，每段独立语义、有段间距。

#### Scenario: 段数恒为 3
- **WHEN** AboutSection 渲染
- **THEN** 右列恰好有 3 个 `<p>` 元素，依次排列

#### Scenario: 段间距
- **WHEN** 段落渲染
- **THEN** 相邻 `<p>` 之间有视觉气息（约 1rem 间距，通过 `space-y-4` 或等价 padding 实现）

#### Scenario: 文案可独立修改
- **WHEN** 开发者修改 AboutSection 内的 paragraphs 数组中任意一项
- **THEN** 页面热更新后对应段落即时反映新内容，无需调整 JSX 结构

---

### Requirement: 品牌标签
关于我区 SHALL 在两列内容下方居中渲染单个品牌标签「Johnson」，使用 pill（药丸）形外观、紫色 accent。

#### Scenario: 标签内容与样式
- **WHEN** 该区渲染
- **THEN** 区块底部居中显示一个 `<span>` 或等价 inline-block 元素，文字为"Johnson"，外观特征：`rounded-full` 圆角、`border` 紫色淡边、`bg` 紫色淡底（亮色 `violet-50` / 暗色 `violet-900/30`）、`text` 紫色深色

#### Scenario: 标签不可点击
- **WHEN** 用户鼠标悬停在标签上
- **THEN** 不触发任何 hover 效果（无 transition、无颜色变化），标签是纯文本展示，不是交互元素

#### Scenario: 标签与上方两列的距离
- **WHEN** 该区任意视口渲染
- **THEN** 标签上方与两列内容下边缘之间有显著间距（≥ 3rem，`mt-12` 或 `mt-16`），形成"section 收尾"的视觉断点

---

### Requirement: 可访问性
关于我区 SHALL 满足基础可访问性要求：语义化 HTML、heading 层级合规、装饰元素不进无障碍树。

#### Scenario: 区块标题在 outline 可见
- **WHEN** 屏幕阅读器列出页面标题大纲
- **THEN** AboutSection 的 `<h2>` 出现在 Hero 的 `<h1>` 之后、ProjectsSection 的 `<h2>` 之前（即两个 h2 同级）

#### Scenario: 文字内容可被读到
- **WHEN** 屏幕阅读器扫描该区
- **THEN** 区块标题 + 副标题 + 3 段 `<p>` + 品牌标签文字"Johnson"均被读出；占位渐变块不被读

#### Scenario: 不创建多余 landmark
- **WHEN** 屏幕阅读器列出 landmark
- **THEN** AboutSection 作为 `<section>` 是 main 内的子区域，不构成新的 landmark 类型；不出现误标的 `<nav>` / `<header>` / `<footer>` 等
