## ADDED Requirements

### Requirement: 全屏展示
Hero Section SHALL 占满视口高度（`min-h-screen`），内容水平垂直居中，在各屏幕尺寸下均不出现垂直截断。

#### Scenario: 桌面端正常渲染
- **WHEN** 用户在桌面浏览器（≥ 1024px）访问首页
- **THEN** Hero Section 高度等于视口高度，姓名、职业、介绍、CTA 按钮均完整可见

#### Scenario: 移动端小屏渲染
- **WHEN** 用户在宽度 < 375px 的手机访问
- **THEN** Hero Section 高度仍等于视口高度，内容垂直居中且不溢出，无横向滚动条

---

### Requirement: 个人信息展示
Hero Section SHALL 展示以下三项内容：姓名（`h1`）、职业描述（副标题）、一句话个人介绍（段落文本）。

#### Scenario: 内容正常渲染
- **WHEN** 页面加载完成
- **THEN** 可见「姓名」「职业」「介绍」三块文本，字体层级清晰可区分

#### Scenario: 长文本边界
- **WHEN** 一句话介绍超过 80 个字符
- **THEN** 文本自动换行，不溢出容器，不遮挡 CTA 按钮

---

### Requirement: CTA 按钮
Hero Section SHALL 包含一个 CTA 按钮，点击后平滑滚动至页面 `#projects` 锚点。

#### Scenario: 锚点存在时跳转
- **WHEN** 页面存在 `#projects` 元素且用户点击 CTA 按钮
- **THEN** 页面平滑滚动至 `#projects` 元素顶部

#### Scenario: 锚点不存在时降级
- **WHEN** 页面不存在 `#projects` 元素且用户点击 CTA 按钮
- **THEN** 按钮无跳转效果，不报错，不刷新页面

---

### Requirement: Canvas 粒子背景
Hero Section SHALL 在 CSS 渐变底色之上叠加 Canvas 粒子层，营造科技感视觉效果。

#### Scenario: 桌面端粒子渲染
- **WHEN** 用户在 `window.innerWidth ≥ 768px` 的设备访问
- **THEN** Canvas 绘制约 80 个静态粒子点，随机分布于背景层

#### Scenario: 移动端粒子减少
- **WHEN** 用户在 `window.innerWidth < 768px` 的设备访问
- **THEN** Canvas 绘制约 30 个粒子，减少 GPU 负担

#### Scenario: Canvas 不支持时降级
- **WHEN** 浏览器不支持 Canvas API
- **THEN** 背景仅显示 CSS 渐变色，内容层正常渲染，无 JS 报错

#### Scenario: 减弱动效偏好
- **WHEN** 用户系统开启 `prefers-reduced-motion: reduce`
- **THEN** Canvas 层不绘制粒子，仅显示纯 CSS 渐变背景

#### Scenario: 窗口尺寸变化
- **WHEN** 用户调整浏览器窗口大小
- **THEN** Canvas 尺寸重新适配，粒子在新尺寸内重新分布，不出现粒子超出画布边界
