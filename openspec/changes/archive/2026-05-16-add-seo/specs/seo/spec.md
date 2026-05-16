## ADDED Requirements

### Requirement: 文档语言声明
HTML 根元素 SHALL 声明与页面内容匹配的 `lang` 属性。

#### Scenario: 中文站使用 zh-CN
- **WHEN** 页面加载完成
- **THEN** `<html>` 元素含 `lang="zh-CN"` 属性

---

### Requirement: 页面标题
HTML SHALL 在 `<head>` 中提供有意义的 `<title>` 元素，体现站点主旨与个人品牌。

#### Scenario: 标题内容
- **WHEN** Google 爬虫或浏览器抓取页面
- **THEN** `<title>` 内容含个人身份占位（如"你的姓名"）与品牌标签（如"Johnson"），长度不超过 60 字符

#### Scenario: 浏览器 Tab 显示
- **WHEN** 用户在浏览器 Tab 中查看页面
- **THEN** Tab 显示 `<title>` 的文本，而非 Vite 默认的 "my-website"

---

### Requirement: Meta 描述
HTML SHALL 在 `<head>` 中提供 `<meta name="description">`，作为 Google SERP 摘要的来源。

#### Scenario: description 存在
- **WHEN** 页面加载完成
- **THEN** `<head>` 含 `<meta name="description" content="...">`，content 长度 ≤ 160 字符

#### Scenario: description 是有意义中文
- **WHEN** 解析 description 内容
- **THEN** 内容是 1-2 句通顺的中文，概述站点定位（个人品牌、项目展示、思考记录等），不堆砌 keyword

---

### Requirement: 爬虫策略
项目 SHALL 在 `public/robots.txt` 提供显式爬虫指令，明示允许搜索引擎索引。

#### Scenario: robots.txt 存在并放行所有 user-agent
- **WHEN** 部署后访问 `<base>/robots.txt`
- **THEN** 文件返回 200，内容包含 `User-agent: *` 与 `Allow: /` 两行

#### Scenario: Sitemap 预留
- **WHEN** 解析 robots.txt
- **THEN** 文件含一行注释格式的 `# Sitemap: ...`，作为未来取消注释即生效的占位

#### Scenario: 不禁用任何路径
- **WHEN** 当前 change 已落地
- **THEN** robots.txt 中**不含任何** `Disallow:` 行（站点暂无需要屏蔽的子路径）

---

### Requirement: Main landmark
应用顶层 SHALL 用 `<main>` 元素包裹页面主内容（即除导航、页脚外的核心 sections）。

#### Scenario: 单个 main 存在
- **WHEN** 屏幕阅读器扫描页面
- **THEN** 检测到**恰好一个** `<main>` landmark，且其位于 `<nav>` 之后

#### Scenario: NavBar 不在 main 内
- **WHEN** 屏幕阅读器列出 landmark
- **THEN** `<nav>` 与 `<main>` 是兄弟节点，不嵌套

---

### Requirement: 标题层级合规
页面 SHALL 维持单一 `<h1>` 与正确递进的 heading 层级（h1 → h2 → h3）。

#### Scenario: 单 h1
- **WHEN** 解析整页 heading
- **THEN** 仅 Hero Section 内含一个 `<h1>`（项目名 / 用户姓名）

#### Scenario: 区块用 h2
- **WHEN** 解析 ProjectsSection（或未来 About / Contact 等）
- **THEN** 区块标题用 `<h2>`

#### Scenario: 卡片名用 h3
- **WHEN** 解析 ProjectCard
- **THEN** 卡片名用 `<h3>`，父级 ProjectsSection 用 h2，无层级跳跃

---

### Requirement: 装饰元素隐藏于无障碍树
纯装饰用 DOM 节点（如渐变背景、占位图块、Canvas 粒子层）SHALL 通过 `aria-hidden="true"` 排除出屏幕阅读器扫描。

#### Scenario: HeroSection 渐变层与 Canvas
- **WHEN** 屏幕阅读器扫描 Hero
- **THEN** 渐变 div 与 canvas 元素带 `aria-hidden="true"`，仅内容卡片（含 h1/p/CTA）被读到

#### Scenario: ProjectCard 占位渐变块
- **WHEN** 屏幕阅读器扫描 ProjectCard
- **THEN** 卡片顶部的 16:9 渐变占位 div（含"首字母"装饰文字）带 `aria-hidden="true"`，仅 `<h3>` 项目名、`<p>` 简介、GitHub 链接被读到

#### Scenario: 未来真图替换时移除 aria-hidden
- **WHEN** 占位块替换为 `<img loading="lazy" src="..." alt="...">`
- **THEN** 移除 `aria-hidden`，`alt` 文本承担可访问性描述（脱离本 change 范围，但 spec 在此说明预期）
