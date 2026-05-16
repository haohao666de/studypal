## Why

`add-hero-section` 落地后，Hero 区域的 Canvas 粒子是静态点阵——加载/刷新/resize/主题切换时重画一次，平时不动。视觉上偏"贴图感"，缺乏科技感粒子背景该有的"鲜活"质感。这个 change 把粒子从静态升级为缓慢飘动，每个粒子各自有随机方向的微速度，飘出边界时从对侧环绕进入。

## What Changes

- **修改 `hero-section` capability**：粒子背景从"静态绘制"升级为"缓慢飘动动画"
  - 每个粒子持有独立的 `(dx, dy)` 速度向量（量级很小，~10–25 px/秒）
  - 使用 `requestAnimationFrame` 驱动每帧位置更新
  - 飘出边界后环绕（torus 拓扑）从对侧进入
  - **保持** `prefers-reduced-motion: reduce` 时完全不动（spec scenario 不变）
  - **保持** Canvas 不支持时降级为纯渐变背景
- **修改 `useParticles` hook 实现**：内部新增 rAF 循环 + 粒子状态数组 + cleanup 取消 rAF
- **不引入**任何粒子库（tsParticles / Three.js 仍然禁止）

**Out-of-scope（严禁实现）：**
- 不做粒子之间的连线（constellation 效果）
- 不做鼠标交互（hover 排斥、点击爆发等）
- 不做 opacity 呼吸/闪烁
- 不做粒子颜色随机化（仍只用亮/暗两套配色）
- 不做透视、3D、视差等任何超出 2D 飘移的效果

## Capabilities

### New Capabilities

（无）

### Modified Capabilities
- `hero-section`：把"Canvas 粒子背景"需求里的"静态粒子"语义升级为"缓慢飘动粒子"。涉及修改 1 条 Requirement、补充 1 条 Scenario、保持 1 条 reduced-motion Scenario 不变

## Impact

- **修改文件**：`src/hooks/useParticles.ts`（核心改造，引入 rAF + 粒子状态 + 边界环绕）
- **不修改文件**：`HeroSection.tsx`、`useTheme.ts`、`DarkModeToggle.tsx`、`index.html`、`index.css`、`App.tsx`——hook 的对外签名 `useParticles(canvasRef)` 保持不变，调用方零侵入
- **新增依赖**：无
- **性能影响**：80 粒子 × 60fps 的 rAF 循环对现代浏览器/移动设备几乎无负担（每帧 ~80 次坐标加减 + 单次 clearRect + 80 次 arc，约 0.1–0.3ms），首屏加载预算 < 2 秒不受影响
- **前置依赖**：本 change 修改的是 `hero-section` capability，正式生效要求 `add-hero-section` 已 `/opsx:archive` 归档（把 hero-section spec 落到 `openspec/specs/hero-section/`）；不归档也可以走完 propose+apply，但语义上 spec delta 会显得游离
- **影响范围**：仅 Hero 视觉层，不涉及路由、数据、API、可访问性 API（aria 标记不变）
