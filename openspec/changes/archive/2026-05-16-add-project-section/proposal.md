## Why

个人品牌站已经有 Hero（含 CTA 按钮）+ NavBar（含「项目」锚点链接）两条主路径指向"项目"，但目标 section 本身还不存在——点击两处都是 URL 片段更新但页面不动。`/opsx:archive add-hero-section` 时遗留的 hero-section spec 已经规定「CTA 锚点不存在时无副作用」，这是个"先建占位、再补内容"的接力。现在到了补内容的回合：用一个卡片式的项目展示区把 Hero 的 CTA、NavBar 的「项目」链接、未来的访客视线都接住。

## What Changes

- 新增 `<section id="projects">` 组件 `ProjectsSection`，放在 `App.tsx` 中 `<HeroSection />` 之后
- 子组件 `ProjectCard`：渲染单张项目卡片，含 4 个字段
  - 项目截图（**本 change 暂用占位渐变块**，后续生产真图后替换；不引入图片资源进 git）
  - 项目名称（h3）
  - 项目简介（1–2 句话客观描述项目是什么，对应你确认的「见解」语义）
  - GitHub 链接（外链按钮，`target="_blank" rel="noopener noreferrer"`）
- 项目数据从 `src/data/projects.ts` 导出的 `Project[]` 取，**预填 4 条占位项目**（slug/name/description/github 全是 placeholder 字符串，方便后续替换）
- **卡片悬浮微特效**：subtle lift + shadow grow + border 颜色微变（具体类名由 design 定）
- **响应式网格**：移动端 1 列、≥640px 2 列（4 卡片正好 2×2）
- **暗色模式**：所有配色用 `dark:` 前缀，沿用既有 `<html>.dark` class 机制
- **不修改 Hero CTA 代码**——`HeroSection.tsx:36` 的 `<a href="#projects">` 早就指向 `#projects`；这次只是真正给它一个目标 `id="projects"`，行为从「URL 更新不滚动」变成「平滑滚动到项目区」。spec 层面 hero-section 的「CTA 锚点存在时跳转」scenario **从来都对**，只是之前没活，现在自动激活
- 类似地，NavBar 的「项目」链接也会自动 work，**不修改 navigation 任何代码**

**Out-of-scope（严禁实现）：**
- 不做项目详情页（点击卡片不弹模态框、不路由跳转、唯一可点出去的是 GitHub 链接）
- 不做项目搜索 / 过滤 / 排序 UI
- 不做技术栈标签（spec 字段只有：截图/名称/简介/GitHub）
- 不做 live demo 链接（spec 没列）
- 不做"查看更多""加载更多"分页（4 卡片一次性渲染完）
- 不做项目数据后端 API（数据写死在 `src/data/projects.ts` 模块里）
- 不做卡片入场动画（悬浮微特效不算入场动画）
- 不做"特色项目"高亮 / 排序
- 本 change **不放真实截图**进仓库，占位渐变块顶替

## Capabilities

### New Capabilities
- `project-section`：Hero 下方的项目展示区，卡片网格，含 4 张项目卡片，悬浮微特效，暗色支持

### Modified Capabilities

（无——hero-section 的 CTA 行为 spec 字面上不变，只是从"未触发"变为"会触发"；navigation 的「项目」链接同理。两个 spec 不需要任何 wording 改动）

## Impact

- **新增文件**：
  - `src/components/ProjectsSection.tsx`（section 容器 + 标题 + 卡片网格）
  - `src/components/ProjectCard.tsx`（单卡片组件）
  - `src/data/projects.ts`（占位数据 + `Project` 类型）
- **修改文件**：`src/App.tsx`（在 HeroSection 之后渲染 ProjectsSection）
- **不修改文件**：`HeroSection.tsx`（其 CTA 锚点已是 `#projects`）、`NavBar.tsx`（其「项目」链接已是 `#projects`）、任何 hook
- **新增依赖**：无
- **新增静态资源**：无（用占位渐变块；真截图后续 change 处理）
- **性能影响**：4 张卡片纯 HTML/CSS，几乎零运行时开销；首屏加载预算无影响
- **可访问性影响**：`<section>` + `<h2>` 标题；卡片是 `<article>` 语义化；GitHub 外链按钮有 `aria-label`
