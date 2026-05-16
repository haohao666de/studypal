## Why

个人品牌站当前页面流是 Hero → Projects。访客先被 Hero 的视觉张力打中，下滑直接看到 4 张项目卡——中间缺一个 "我是谁、为什么相信我做的这些项目" 的过渡区。这次补上一个 About Section，承担三件事：（1）放一张本人照片让访客对接真实身份；（2）三段简介把 Hero 的"姓名 + 职业 + 一句话"展开成一段叙事；（3）给出品牌标签「Johnson」作为视觉记忆点。

## What Changes

- 新增 `<section id="about">` 组件 `AboutSection`，**插在 `App.tsx` 中 `<HeroSection />` 与 `<ProjectsSection />` 之间**
- **桌面端布局**：两列 grid
  - 左列：本人照片（4:5 或 1:1 比例），**本 change 用占位渐变块**（与 ProjectCard 占位一致策略），未来你换真图
  - 右列：3 段简介 `<p>` 文字，每段占位文案，可后续替换
- **下方品牌标签**：横向居中的 pill「Johnson」，placeholder 字体大、带紫色 accent，放在两列之下、section 底部
- **移动端**：堆叠为单列，照片在上、文字居中、标签居下
- **暗色模式**：所有元素经 `dark:` 前缀覆盖配色（沿用既有 `<html>.dark` class 机制）
- **不更新 NavBar**：NavBar 当前 3 条链接（首页/项目/联系我）维持不变，本 change 不加「关于」链接（NavBar spec 没要求；如果要加是另一次 change 的事）
- **不修改任何既有组件**

**Out-of-scope（严禁实现）：**
- **不做联系我的表单**（这是用户明确点名的红线）
- 不做关于页路由 / 详情页
- 不做"下载简历"按钮、社交媒体图标矩阵、邮箱链接等任何 contact-adjacent 功能
- 不做技能进度条 / 时间线 / 数字统计（如 "已上线项目 N 个、Coding X 年" 之类）
- 不做照片轮播（只一张）
- 不做多个品牌标签（"Johnson"是单标签）
- 不做照片旁的 floating 装饰（圆点、几何形）
- 不做照片入场动画 / 滚动进入触发动画
- 不在本 change 引入真实照片资源（占位渐变块顶替；未来 change 处理 image asset）
- 不更新 NavBar / 不修改 hero-section / project-section / theme-switcher 任何 spec

## Capabilities

### New Capabilities
- `about-section`：Hero 与 Projects 之间的关于我区，含照片占位、3 段简介、品牌标签，响应式两列布局，暗色支持

### Modified Capabilities

（无）

## Impact

- **新增文件**：`src/components/AboutSection.tsx`
- **修改文件**：`src/App.tsx`（在 `<HeroSection />` 与 `<ProjectsSection />` 之间插入 `<AboutSection />`）
- **不修改文件**：`HeroSection.tsx`、`ProjectsSection.tsx`、`NavBar.tsx`、所有 hooks、所有 data、所有 spec
- **新增依赖**：无
- **新增静态资源**：无（照片用占位渐变块；真照片由后续 change 处理）
- **性能影响**：纯 HTML/CSS，零运行时开销
- **可访问性影响**：`<section>` + `<h2>` 标题；照片占位块带 `aria-hidden="true"`（占位无信息）或真图时填 `alt`；标签是 `<span>` 带 `aria-label`
