## Phase 1. index.html meta 改造

- [x] 1.1 把 `<html lang="en">` 改为 `<html lang="zh-CN">`
- [x] 1.2 把 `<title>my-website</title>` 改为 `<title>Johnson</title>`
- [x] 1.3 在 `<title>` 之前添加 `<meta name="description" content="一个个人品牌站，记录我做过的项目、写过的思考、走过的路。" />`
- [x] 1.4 不动 `<meta charset>` / `<meta viewport>` / `<link rel="icon">` / FOUC 同步脚本

## Phase 2. robots.txt

- [x] 2.1 创建 `public/robots.txt`，内容包含：`User-agent: *`、`Allow: /`、一行注释 `# Sitemap: https://example.com/sitemap.xml`
- [x] 2.2 确认 Vite 构建后 `dist/robots.txt` 存在（`npm run build` 后 grep）

## Phase 3. App.tsx 加 main landmark

- [x] 3.1 把 `<NavBar />` 之后的 `<HeroSection />` + `<ProjectsSection />` 用 `<main>` 包裹
- [x] 3.2 验证 NavBar **不在** main 内
- [x] 3.3 验证 main 内布局视觉上不变（main 默认 block，不带 padding/margin）

## Phase 4. ProjectCard 装饰元素 aria-hidden

- [x] 4.1 在 `<div className="flex aspect-video items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br...">` 这个占位块上加 `aria-hidden="true"` 属性
- [x] 4.2 确认其他元素（`<h3>`、`<p>`、`<a>`）的 a11y 标记不动

## Phase 5. 语义化审查复检

- [x] 5.1 用 grep 确认整个 src/ 中只有一个 `<h1` （应该只在 HeroSection.tsx）
- [x] 5.2 用 grep 确认 ProjectsSection 用 `<h2`、ProjectCard 用 `<h3`
- [x] 5.3 用 grep 确认 HeroSection 的渐变 div 和 canvas 都已带 `aria-hidden="true"`（应该已经有）
- [x] 5.4 用 grep 确认 NavBar 顶层是 `<nav` 且有 `aria-label`
- [x] 5.5 用 grep 确认 ProjectCard 顶层是 `<article`

## Phase 6. 构建 + meta 验收

- [x] 6.1 `npx tsc -b --noEmit` 通过
- [x] 6.2 `npm run build` 通过；`dist/index.html` 含新的 title/description/lang；`dist/robots.txt` 存在
- [x] 6.3 浏览器 view-source（`http://localhost:5173/`）确认 `<head>` 中能看到新 title + description；浏览器 Tab 显示新标题
- [x] 6.4 访问 `http://localhost:5173/robots.txt` 返回 200 + 正确内容
- [x] 6.5 用 DevTools Accessibility panel 验证 landmark 列表中有且只有一个 main，且与 nav 同级
