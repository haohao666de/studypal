## Why

个人品牌站当前 `index.html` 只有最基础的 charset / viewport / favicon / 一个默认 `<title>my-website</title>`，没有 `<meta name="description">`。Google 抓页面后 SERP 上显示的是默认无意义标题 + 自动截取的随机文字片段，没法构成"个人品牌"的第一印象。同时项目里也没有 `robots.txt` 显式声明"欢迎索引"——虽然默认放行，但少一份明确的 policy。最后，组件里语义化 HTML 实际已经在做（`<nav>`、`<section>`、`<article>`、`<h1-h3>`），但缺少一次集中审查留痕。

这次 change **只做 SEO 最小集**（按你确认的范围）：
1. 写明 title + description（含中文/英文双语友好的字段）
2. 加 `public/robots.txt`，显式允许 Google + 其他 user-agent
3. 对现有组件做一次语义化 HTML 审查并出报告（同时修补发现的问题）

**不包含**社交分享卡片（og:* / twitter:card）、JSON-LD、canonical URL、favicon 改动等更"重"的社交身份增强——那是下一次 change 的事。

## What Changes

- **修改 `index.html` 的 `<head>`**：
  - `<title>` 从默认 `my-website` 改为有意义的 placeholder，比如 `Johnson`（与 Hero / About 占位文案保持一致；用户后续替换为真实姓名）
  - `<html lang="en">` 改为 `<html lang="zh-CN">`（站点主要内容是中文）
  - 新增 `<meta name="description" content="...">`，placeholder 内容是 1–2 句中文站点定位介绍（用户后续替换）
  - **不动** 已有的 FOUC 防闪同步脚本和 `<link rel="icon">`
- **新增 `public/robots.txt`**：显式允许所有 user-agent 索引整站，并预留 `Sitemap:` 行（注释掉，待你有 sitemap 时启用）
- **语义化 HTML 审查**：
  - 对 `HeroSection`、`NavBar`、`ProjectsSection`、`ProjectCard`、`App` 做静态结构审查
  - 出一份审查报告（直接写到 design.md 的"审查清单"小节），列出当前已合规的地方与需要修补的地方
  - 修补发现的小问题（如缺失的 `<main>` 包裹、heading 层级跳跃、装饰元素未加 `aria-hidden` 等）。**不重构组件结构**，只做精确补丁

**Out-of-scope（严禁实现）：**
- 不做 og:* / twitter:card / 社交分享卡片
- 不做 JSON-LD / schema.org 结构化数据
- 不做 canonical URL（用户没提；目前是单页站，canonical 意义有限）
- 不做 sitemap.xml 自动生成（robots.txt 里只预留注释，不实现 sitemap）
- 不做 favicon 改动（沿用现有 `/favicon.svg`）
- 不做 SSR / SSG 改造（Vite SPA 留作下一次决策）
- 不做 keyword meta（已被现代搜索引擎弃用）
- 不做"加 alt 到不存在的图片"（当前所有项目截图 / About 头像都是渐变占位 `<div>`，无 `<img>` 可加）
- 不做 sitemap.xml
- 不做 hreflang / 多语言切换
- 不做 Google Analytics / 任何追踪脚本
- 不修改任何组件的功能行为；语义化修补仅限属性 / wrapper / aria 层

## Capabilities

### New Capabilities
- `seo`：基础 SEO meta + 爬虫策略 + 语义化合规底线

### Modified Capabilities

（无——本 change 不改任何 spec 的 Requirement / Scenario；hero-section / navigation / project-section / theme-switcher 行为字面意义不变。语义化修补属于"补 spec 已经隐含但代码没显化"的边角，不构成 capability 改变）

## Impact

- **修改文件**：
  - `index.html`（`<html lang>` + `<title>` + `<meta description>`）
  - 视审查发现可能轻微修改：`src/App.tsx`（加 `<main>` 包裹？）、`src/components/HeroSection.tsx`（可能补 aria-* 到装饰层）、其他组件可能补 `aria-hidden` 或调 heading 层级
- **新增文件**：`public/robots.txt`
- **不修改文件**：所有 hooks、所有 data、所有 spec（既有的）
- **新增依赖**：无
- **新增静态资源**：仅 `public/robots.txt`
- **性能影响**：零（meta tag 是字符级别开销）
- **可访问性影响**：**净正面**——语义化修补会让屏幕阅读器体验更好
- **构建产物影响**：`index.html` 体积 +200 字节左右；`robots.txt` 会被 Vite 直接拷到 `dist/`
