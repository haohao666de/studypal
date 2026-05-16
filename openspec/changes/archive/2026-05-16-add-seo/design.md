## Context

Vite + React SPA，部署到 GitHub Pages（base path `/my-website/`）。所有内容客户端渲染（CSR）；Google 现代爬虫能执行 JS 取到内容，但 `<head>` 里的 meta（title/description/lang）是爬虫**第一时间**读到的字段，决定 SERP 上的标题和摘要——这部分必须服务器端就正确。

当前 `index.html` 的 `<head>`：

```html
<meta charset="UTF-8" />
<script>...FOUC 同步脚本...</script>
<link rel="icon" type="image/svg+xml" href="/favicon.svg" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>my-website</title>
```

问题清单：
1. `<html lang="en">` 与中文内容矛盾
2. `<title>my-website>` 是 Vite 默认值，无个人品牌信息
3. 无 `<meta name="description">`，Google SERP 摘要会自动截取页面随机文字
4. 无 `robots.txt`（虽然 Google 默认放行，但缺一份明示 policy）
5. 组件级语义化大体已合规，但有 2-3 处可补丁（App.tsx 缺 `<main>`、ProjectCard 占位 div 装饰应 aria-hidden）

## Goals / Non-Goals

**Goals:**
- `<html lang="zh-CN">`
- 有意义的 `<title>` placeholder（个人品牌 + 副品牌「Johnson」）
- `<meta name="description">` placeholder，1-2 句中文，~100 字符
- `public/robots.txt` 显式允许全 user-agent，预留 `Sitemap:` 注释行
- App.tsx 用 `<main>` 包裹 sections，让屏幕阅读器的 landmark 列表更标准
- ProjectCard 的占位渐变 div 加 `aria-hidden="true"`（装饰元素不应进无障碍树）
- 出一份审查报告（在本 design 文档内嵌入"审查清单"小节，便于 verify 阶段对照）

**Non-Goals:**
- 不做 og:* / twitter:card（按用户范围确认）
- 不做 JSON-LD 结构化数据
- 不做 canonical URL（单页站，meaning 有限；引入 placeholder URL 反而不准确）
- 不做 sitemap.xml 实际生成（仅在 robots.txt 注释行预留）
- 不改 favicon / 不加 PWA manifest
- 不重构组件——只做属性级补丁

## Decisions

### 决策 1：`<title>` 文案——`Johnson`

选择：**`<title>Johnson</title>`**

原因：
- 沿用 Hero 占位"你的姓名" + About 占位品牌标签「Johnson」，三个 placeholder section 形成"姓名 — 品牌 — 简介"一致的语义网。
- 用 em-dash `—`（U+2014）而非 `-` 或 `|`：em-dash 是更典雅的标题分隔符。
- 长度 ~12 字符，远小于 Google SERP ~60 字符截断阈值。
- 用户后续把"你的姓名"替换为真实姓名即可，标签结构稳定。

### 决策 2：`<meta name="description">` 文案——一句话定位

选择：**`content="一个个人品牌站，记录我做过的项目、写过的思考、走过的路。"`**

字符数 ~28 中文字符（约 56 字节），远小于 SERP 摘要截断阈值（~160 字符）。

原因：
- 不超过 100 字符是 SEO 最佳实践——保证桌面与移动 SERP 都不截断。
- 一句话，主谓宾完整，搜索引擎"理解"难度低。
- 不堆砌 keyword（现代算法不看 meta keywords，只看 description 是否能"自然描述页面"）。

### 决策 3：`<html lang="zh-CN">` 而非 `zh` 或 `zh-Hans`

选择：**`zh-CN`**

原因：
- `zh-CN` 是 IANA 注册的中国大陆中文（简体）惯例；屏幕阅读器（NVDA / VoiceOver / TalkBack）对它支持最稳。
- `zh-Hans`（简体）更"现代标准"但工具支持参差。
- `zh` 无地区/字形信息，过于宽泛。
- 项目主要内容是简体中文（hero/about/projects 全简体），`zh-CN` 准确。

### 决策 4：`robots.txt` 内容——显式 allow + 预留 sitemap

选择：

```txt
User-agent: *
Allow: /

# Sitemap: https://example.com/sitemap.xml
```

原因：
- `User-agent: *` 覆盖所有爬虫（Google / Bing / 百度 / 等等）。
- `Allow: /` 显式放行整站。等价于"不写 robots.txt"的默认行为，但显式声明对运维 / SEO 审计更友好。
- 不写 `Disallow:` 任何路径（暂时没有需要屏蔽的 admin / api / drafts）。
- `Sitemap:` 行**注释**留出来，等未来真的有 sitemap 时去掉 `#` 即可——本 change 不生成 sitemap.xml。
- 文件放 `public/robots.txt`，Vite 自动复制到 `dist/robots.txt`，部署后 URL 是 `https://<domain>/my-website/robots.txt`——**注意**：GitHub Pages base path 是 `/my-website/`，搜索引擎可能找不到根 `/robots.txt`。**这是 GitHub Pages 子路径部署的固有限制**，本 change 不在此回避（如果将来上自有域名，URL 直接是 `/robots.txt` 就生效）。

### 决策 5：`<main>` landmark 加在 App.tsx 而非每个 section

选择：

```tsx
<>
  <NavBar />
  <main>
    <HeroSection />
    <ProjectsSection />
  </main>
</>
```

原因：
- 一个页面**有且仅有一个 `<main>`**（HTML5 规范），App.tsx 是装配点，是放 main 唯一合适的地方。
- `<NavBar />` 必须**在 `<main>` 之外**——它是站点级导航，不是页面主内容。
- 不动 HeroSection / ProjectsSection 内部结构。

### 决策 6：ProjectCard 占位渐变 div 加 `aria-hidden="true"`

选择：**在 `<div className="aspect-video...">` 这个占位块上加 `aria-hidden="true"`**

原因：
- 当前占位 div 内部有 `<span>{project.name[0]}</span>` —— 首字母对屏幕阅读器是噪音（不是真实信息）。
- `<h3>{project.name}>` 已经在 div 之外提供了完整项目名给 SR，占位 div 的首字母重复无意义。
- 真照片来时换 `<img loading="lazy" alt="...">`，alt 写有意义描述，*移除*这个 aria-hidden——这是 design 决策 8 在 add-project-section 已经预声明的过程。

### 决策 7：审查清单（嵌入在此供 verify 对照）

| 检查项 | 当前状态 | 本 change 处理 |
|---|---|---|
| `<html lang>` 与内容语言一致 | ❌ `lang="en"` 但内容中文 | ✅ 改 `zh-CN` |
| `<title>` 有品牌信息 | ❌ Vite 默认 | ✅ 改有意义文案 |
| `<meta name="description">` | ❌ 不存在 | ✅ 新增 |
| `<meta charset="UTF-8">` | ✅ 存在 | 不动 |
| `<meta viewport>` | ✅ 存在 | 不动 |
| `<link rel="icon">` | ✅ 存在 | 不动 |
| FOUC 同步脚本 | ✅ 存在（在 `<head>` 最早） | 不动（保持位置） |
| `<main>` landmark | ❌ App.tsx 没 main | ✅ 加 `<main>` 包裹 sections |
| `<nav>` landmark | ✅ NavBar 已用 | 不动 |
| 一个 `<h1>` | ✅ Hero 内 | 不动 |
| heading 层级（h1 → h2 → h3） | ✅ Hero h1 / Projects h2 / Card h3 | 不动 |
| `<article>` 用于自包含卡片 | ✅ ProjectCard 用了 | 不动 |
| 装饰层 `aria-hidden` | ✅ Hero 渐变 + Canvas 已加 | 补 ProjectCard 占位 div |
| 链接 focus-visible | ✅ Hero CTA / NavBar / ProjectCard 全有 | 不动 |
| 按钮 `aria-label`（无文字按钮） | ✅ DarkModeToggle / GitHub 链接已有 | 不动 |
| `lang` attribute on sections | N/A（全中文，html lang 已覆盖） | 不动 |
| Skip-to-main link | ❌ 不存在 | **本 change 不加**（属于 a11y enhancement 不属于 SEO 最小集；若 spec 没要求） |
| 404 页 / 错误页 SEO | N/A（SPA + 单页） | 不处理 |

### 决策 8：`<title>` 与 `<meta description>` 是否需要 i18n？

选择：**不做**

原因：
- 当前站是单一中文版本，`<html lang="zh-CN">` 就够了。
- 未来若加英文版本（需要 i18n 框架 + 路由 + react-i18next），那次 change 自然会处理多语言 head——本 change 不预先抽象。

## Risks / Trade-offs

- **GitHub Pages 子路径**：robots.txt 部署后真实 URL 是 `/my-website/robots.txt`，而搜索引擎默认查 `/robots.txt`（域根）。如果用户后续配置自定义域名（如 `johnsonshi.dev`），robots.txt 自动生效；现在 `<github-username>.github.io` 这个公共域下其他人也在用，自家 `robots.txt` 不会被 Google 当作子目录 site 的 policy 处理。**接受这个限制**——它属于"主机环境约束"，不是本 change 能解决的。
- **`<title>` placeholder 含"你的姓名"** → 上线前用户必须替换。Mitigation：在 proposal Impact + design 中明确标注。
- **`<main>` 加入后 CSS 是否受影响？** → `<main>` 默认是 block element，没自带样式；现有 Tailwind 没有 `main {}` 全局选择器；不会影响布局。
- **ProjectCard 加 `aria-hidden` 后视觉无变化** → CSS 不依赖 aria 属性。安全补丁。
- **SEO 效果不会立刻显现** → Google 重新抓取页面 + 索引 + SERP 反映新 title/description 通常需要 1-7 天。本 change 不提供"立即可见结果"。

## Migration Plan

- 修改 `index.html`、`App.tsx`、`ProjectCard.tsx`；新增 `public/robots.txt`
- 无 DB / API / 依赖变更
- 回滚：`git revert`
- 部署后**手动** Google Search Console 提交 URL（本 change 不自动；这是项目主决策的事）

## Open Questions

- 无（范围最小集、文案 placeholder 已敲定）
