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
Hero Section SHALL 在 CSS 渐变底色之上叠加 Canvas 粒子层，粒子以缓慢随机方向飘动，营造鲜活的科技感视觉效果。每个粒子持有独立速度向量，飘出 Canvas 边界时从对侧环绕进入。

#### Scenario: 桌面端粒子渲染
- **WHEN** 用户在 `window.innerWidth ≥ 768px` 的设备访问
- **THEN** Canvas 绘制约 80 个粒子，每个粒子以约 10–30 px/秒的速度沿各自随机方向缓慢飘动

#### Scenario: 移动端粒子减少
- **WHEN** 用户在 `window.innerWidth < 768px` 的设备访问
- **THEN** Canvas 绘制约 30 个粒子，飘动速度量级与桌面端一致，整体 GPU 负担显著低于桌面端

#### Scenario: 粒子飘出边界环绕
- **WHEN** 任一粒子在动画过程中沿 x 或 y 轴飘出 Canvas 可视区域
- **THEN** 该粒子从对侧边界以相同速度向量重新进入，画布内可见粒子总数始终保持初始数量，不出现"凭空消失"或"突兀冒出"的视觉突变

#### Scenario: Canvas 不支持时降级
- **WHEN** 浏览器不支持 Canvas API 或 `getContext('2d')` 返回 null
- **THEN** 背景仅显示 CSS 渐变色，内容层正常渲染，无 JS 报错，无动画循环建立

#### Scenario: 减弱动效偏好——静态降级
- **WHEN** 用户系统开启 `prefers-reduced-motion: reduce`
- **THEN** Canvas 仍绘制粒子（数量与上述桌面端/移动端 scenario 一致），但**不进入动画循环**——粒子位置完全静止，不消耗 `requestAnimationFrame`

#### Scenario: 减弱动效偏好——运行时切换
- **WHEN** 用户在浏览过程中打开或关闭系统"减少动效"设置
- **THEN** 页面无需刷新，动画循环立即对应启动或停止，粒子从飘动平滑过渡到静止（或反向）

#### Scenario: 窗口尺寸变化
- **WHEN** 用户调整浏览器窗口大小
- **THEN** Canvas 尺寸重新适配，粒子在新尺寸内重新分布并继续按各自速度飘动，不出现粒子超出画布边界

#### Scenario: 主题切换时粒子颜色实时更新
- **WHEN** 用户切换明暗主题（`<html>` 的 `dark` class 添加或移除）
- **THEN** 下一帧起粒子使用对应主题的填充色，无需等待 resize 或刷新，且不打断粒子位置的连续运动

#### Scenario: 组件卸载时释放动画循环
- **WHEN** 使用 `useParticles` 的组件被卸载
- **THEN** 关联的 `requestAnimationFrame` 句柄被 `cancelAnimationFrame` 取消，关联的 `MutationObserver` 与 `resize`、`matchMedia change` 监听器全部解除，浏览器不再针对已卸载组件继续派发帧或事件
