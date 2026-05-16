## Phase 1. 粒子状态模型与初始化

- [x] 1.1 在 `useParticles.ts` 顶部定义 `type Particle = { x: number; y: number; dx: number; dy: number; r: number }`
- [x] 1.2 把现有 `drawParticles(canvas)` 拆分为 `initParticles(width, height, count): Particle[]`（生成数组）+ `paintFrame(ctx, particles, fill, w, h)`（按当前位置画一次）
- [x] 1.3 速度向量生成：`dx, dy` 各从 `[-0.4, 0.4]` 均匀分布随机取值，半径 `r` 保持原 `Math.random() * 1.6 + 0.6`

## Phase 2. rAF 动画循环

- [x] 2.1 在 `useParticles` 的 effect 内引入闭包变量 `let rafId: number | null = null`、`let particles: Particle[] = []`、`let currentFill = computeFill()`
- [x] 2.2 编写 `tick()`：每帧 `particles.forEach(p => { p.x += p.dx; p.y += p.dy })`，然后 `paintFrame`
- [x] 2.3 在 `tick` 末尾 `rafId = requestAnimationFrame(tick)`，形成自循环
- [x] 2.4 早 return 路径（reduced-motion 或 Canvas 不支持）下：仍 `paintFrame` 一次（满足 spec scenario「静态降级」「Canvas 不支持时降级」），但不启动 rAF 循环

## Phase 3. 边界环绕

- [x] 3.1 在 `tick` 内每个粒子位置更新后立即做环绕修正：`if (p.x < 0) p.x += w; else if (p.x > w) p.x -= w`，y 同理
- [x] 3.2 验证：人为把某粒子 `dx` 设为大正值，确认它从右出后立刻从左进入，画面无空洞

## Phase 4. 与现有响应机制对接

- [x] 4.1 resize 监听器内：重新计算 `cssWidth/cssHeight`、调整 canvas buffer 尺寸、重新 `initParticles`、若动画在跑则继续；若 reduced-motion 则 `paintFrame` 一次
- [x] 4.2 主题切换 MutationObserver 回调：只更新 `currentFill = computeFill()`，**不重新初始化粒子**（位置连续）
- [x] 4.3 新增 `matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', handler)`：reduce 变 true 时 `cancelAnimationFrame` 并 `paintFrame` 一次定格；reduce 变 false 时 `requestAnimationFrame(tick)` 重启

## Phase 5. cleanup 完整性

- [x] 5.1 effect 的 return 函数内：`if (rafId !== null) cancelAnimationFrame(rafId)`
- [x] 5.2 同时 `removeEventListener('resize', ...)`、`themeObserver.disconnect()`、`reducedMotionMQL.removeEventListener('change', ...)`
- [x] 5.3 在 `tick` 入口加 `if (!canvas.isConnected) return`，作为额外的卸载竞态保护

## Phase 6. 视觉验收

- [x] 6.1 启动 dev server，肉眼观察桌面端粒子是否"缓慢飘动、各自方向不同、不打架"
- [x] 6.2 把窗口宽度拖至 < 768px，确认粒子数减少且仍在动
- [x] 6.3 DevTools 切到 iPhone 模拟器，确认无横向滚动、动画流畅、CPU 不飙升
- [x] 6.4 DevTools 命令面板 "Emulate CSS prefers-reduced-motion: reduce" → 刷新页面 → 确认粒子静止但仍可见
- [x] 6.5 DevTools 切换 reduced-motion 选项**不刷新**，确认动画动态启停（验证 spec 新增 scenario「运行时切换」）
- [x] 6.6 点暗色切换 → 确认粒子换色且**位置连续**（不重置）
- [x] 6.7 关闭浏览器 Tab → 确认无后台 rAF 报错（开发者工具 Performance 录制确认动画循环已停）

## Phase 7. TypeScript 与代码体积检查

- [x] 7.1 `npx tsc -b --noEmit` 通过
- [x] 7.2 `npm run build` 通过，对比 bundle 体积，确认增量 < 1KB（动画化纯逻辑，无新依赖）
