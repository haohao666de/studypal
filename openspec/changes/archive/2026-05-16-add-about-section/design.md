## Context

页面当前结构（`App.tsx`）：

```
NavBar (fixed top)
HeroSection (#hero, min-h-svh)
ProjectsSection (#projects, py-20 sm:py-28, bg-slate-50/dark:bg-slate-950)
```

本 change 在两个 section 之间插入 `<AboutSection id="about">`。设计要点：与 Projects 视觉风格保持一致（圆角、阴影、渐变占位、暗色配色），但布局重心是"人物"（左照片+右文字两栏），与 Projects 的"卡片网格"形成节奏对比。

## Goals / Non-Goals

**Goals:**
- 一个 `<section id="about">` 挂在 Hero 与 Projects 之间
- 桌面端两列 grid：左照片（占 1 列）+ 右文字（占 1 列），等宽
- 移动端单列堆叠：照片 → 文字 → 标签
- 照片占位用渐变块（与 ProjectCard 一致策略，方便后续统一替换）
- 3 段 `<p>` 简介，每段独立段落、有合适的行高与段间距
- 品牌标签「Johnson」用 pill 风格，居中放在两列下方
- 暗色支持，`<html>.dark` class 驱动
- 区块的 padding / `<h2>` 标题与 Projects 一致，整体节奏统一

**Non-Goals:**
- 不做联系表单 / 邮箱 / Social icons
- 不做"下载简历"
- 不做技能条 / 时间线 / 统计数字
- 不做照片轮播
- 不做多个品牌标签
- 不做装饰元素（floating 几何形 / 圆点等）
- 不做入场 / 滚动触发动画
- 不引入真实照片资源
- 不修改 NavBar / Hero / Projects 任何文件
- 不引入图片处理库

## Decisions

### 决策 1：单组件文件，不拆 PhotoCard / IntroParagraph 子组件

选择：**`AboutSection.tsx` 一个文件搞定**

原因：
- About Section 内部结构只有"照片占位 + 3 段文字 + 1 个标签"，总元素数量很少（< 10 个 DOM 节点），不像 ProjectsSection 那样有可重复的"卡片"概念。
- 拆子组件没有复用价值（不会有第二个 AboutSection），徒增文件数。
- 单文件读起来更线性、更易改。

### 决策 2：布局——`grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-16` 而非 flex

选择：**CSS Grid 双列**

原因：
- Grid 的等宽列对照片+文字这种"两个内容块平起平坐"的语义最贴切。
- 移动端单列只需 `grid-cols-1`，无需调整 flex-direction。
- 断点选 `lg:` (1024px) 而非 `sm:`：左照片需要足够大才有"人物展示"感（< 1024px 时太挤，照片会被压成小方块），所以单列保持到 lg。
- `gap-10 lg:gap-16` 给两列留充足气息。

### 决策 3：照片占位——4:5 比例 + 头像首字母

选择：**`aspect-[4/5]` 渐变占位块，中央显示一个首字母字符**

原因：
- 个人头像通常 portrait（3:4 或 4:5 比例），不是 16:9（那是 ProjectCard 用的，对应项目截图）。两个占位用不同比例让人一眼分辨场景。
- 首字母用 Hero 占位文案的首字（"你"），保持视觉品牌一致。
- 渐变色复用 ProjectCard 的渐变（`from-violet-200 to-sky-200`），减少调色板分歧。

```tsx
<div className="aspect-[4/5] rounded-3xl bg-gradient-to-br from-violet-200 to-sky-200 dark:from-violet-900 dark:to-slate-800 flex items-center justify-center overflow-hidden">
  <span className="text-7xl font-bold text-white/70">你</span>
</div>
```

### 决策 4：3 段简介——`<p>` 数组 + map，不是 3 个写死的 `<p>`

选择：**`const paragraphs = ['...', '...', '...']` + `.map`**

原因：
- 与 ProjectsSection 的 `projects.map` 风格统一。
- 改 3 段文字时只需改 paragraphs 数组，不动 JSX 结构。
- 移除中间段也是改数据一行的事。
- 段间距通过 className `space-y-4` 或每个 `<p>` 的 `mt-4` 控制，二选一即可（推荐 parent 用 `space-y-4` 简洁）。

### 决策 5：品牌标签——pill 样式，居中，紫色 accent

选择：**`<span className="inline-flex items-center rounded-full border border-violet-400/40 bg-violet-50 px-5 py-2 text-base font-medium text-violet-700 dark:border-violet-500/40 dark:bg-violet-900/30 dark:text-violet-300">Johnson</span>`**

容器 wrapper 用 `flex justify-center mt-12 lg:mt-16` 居中放在两列下面。

原因：
- pill 风格 + 紫色 accent 既和 Hero CTA、NavBar hover 配色 system 一致，又比 CTA 实心紫色淡——它是个标签不是按钮，视觉权重适中。
- 居中是因为"品牌标签"是一句宣言式的强调，不属于某一列，应在 section 底部居中独立强调。
- 不加任何 hover 或 transition——它不是交互元素。
- 不加 emoji 或图标——简洁纯文字。

### 决策 6：section 容器配色——`bg-white dark:bg-slate-950`（与 Projects 反相）

选择：**亮色 `bg-white`、暗色 `bg-slate-950`**

原因：
- Hero 没有显式背景色（背景是渐变层 + Canvas）；Projects 用 `bg-slate-50 dark:bg-slate-950`。
- 让 About 用 `bg-white dark:bg-slate-950` 形成"白 / 灰 / 白"的微微节奏对比：
  - Hero（含渐变）
  - About（纯白）
  - Projects（淡灰）
- 暗色下 About 与 Projects 都用 `slate-950` 是因为暗色版无所谓"白 vs 灰"——slate-950 之间一致没问题；亮色版用 white 才有节奏感。
- *备选*：About 也用 `bg-slate-50`——拒绝，因为白底让照片占位渐变块更"跳"出来，对人物展示有利。

### 决策 7：标题文案——`<h2>关于我</h2>`，副标题 `<p>` 略带温度

选择：**`关于我` + 副标题 `一句话定义我`（或 placeholder 接近的措辞）**

原因：
- `关于我` 是最直接的本地化习惯，spec 没限定具体措辞。
- 副标题可选，但保留对应 ProjectsSection 的 "一些我做过、还在做、想做的事"——结构上对称。
- 副标题 placeholder："不擅长被一句话定义，但还是给你写了三段。"——本 change 用 placeholder。

### 决策 8：照片 + 标签的 alt / aria 策略

- 照片占位是装饰渐变块，**不带任何信息**：
  - 用 `<div role="img" aria-label="头像占位">` 或更简单地 `aria-hidden="true"`
  - 真照片来时换成 `<img loading="lazy" alt="...">`，alt 写真实描述
- 标签「Johnson」是 visible 文本，无需额外 `aria-label`；屏幕阅读器直接读

### 决策 9：scroll-mt-* / NavBar 偏移？

选择：**不加 scroll-mt-***（与 Projects 一致策略）

原因：
- NavBar 是 fixed 70px 左右高度，scroll 到 #about 顶部会被遮一部分 padding。
- 与 ProjectsSection 当前行为一致（也未加 scroll-mt-*）。
- 如果未来要统一加锚点偏移，应在 hero-section 全局 CSS 层加 `html { scroll-padding-top: 4rem }`，那是单独 change。

## Risks / Trade-offs

- **占位渐变块 vs 真人照** → 视觉冲击差距大，但与 ProjectCard 占位策略一致，用户能预期"先占位再补图"
- **触屏无 hover**：照片块没设 hover 特效，标签也没；本 section 无 hover 状态需要担心
- **3 段文字超长**：placeholder 是短文案；真实文案可能超长堆积成"一堵字墙"。Mitigation：每段限制 ~2-4 句话；CSS 不强制截断（与 ProjectCard 的 line-clamp 不同——About 不希望截断关键信息）
- **lg 断点之前（768px ≤ vw < 1024px）单列堆叠**：照片可能在大平板上看起来略大、占满。Mitigation：单列时给 `<div>` 一个 `max-w-md mx-auto` 限制宽度。本 change 不做（先看视觉效果）。
- **品牌标签「Johnson」是 fixed text**：未来如果换标签内容，只需改 AboutSection 内一个字符串

## Migration Plan

- 单 commit，新增 1 文件 + 修改 App.tsx 一处。无 DB / API / 依赖变更
- 回滚：`git revert`
- 替换真照片：把 AboutSection 内的占位 `<div>` 换成 `<img loading="lazy" src={...} alt={...} />`——单文件改动

## Open Questions

- 无（位置、占位策略、标签样式、文案占位均已在 propose 阶段敲定）
