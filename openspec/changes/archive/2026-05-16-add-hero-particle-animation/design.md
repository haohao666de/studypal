## Context

`add-hero-section` 已经实现了 `useParticles` hook，特征是**静态绘制**：effect 内一次 `drawParticles(canvas)`，加上 resize / 主题切换两个外部触发点重绘。design.md 里把"粒子动画"明确划为 Non-Goal，理由是当时认为"静态点阵 + 渐变背景"已足够营造科技感，且零 RAF 循环对 CPU 友好。

实际落地后视觉验收发现，静态粒子缺乏鲜活感，**这次 scope expansion** 把 Non-Goal 翻案：引入缓慢飘动动画，但仍**严守"零外部依赖、reduced-motion 完全停动"两条红线**。

## Goals / Non-Goals

**Goals:**
- 每个粒子持有独立 `(x, y, dx, dy)`，每帧 rAF 内 `x += dx; y += dy`，造成"各自缓慢随机方向飘移"的视觉
- 粒子飘出 canvas 边界时**环绕**（torus）：`x < 0` 时 `x += width`、`x > width` 时 `x -= width`，y 同理
- `prefers-reduced-motion: reduce` 时**完全不进入 rAF 循环**——保持纯静态（spec 此 scenario 不变）
- Canvas 不支持时静默降级（仍只显示渐变背景）
- hook 的对外签名 `useParticles(canvasRef): void` 完全不变，HeroSection 不需要任何改动
- rAF id 在组件卸载、reduced-motion 切换、canvas ref 变化时正确 cancel，无内存/帧泄漏

**Non-Goals:**
- 不做粒子之间连线（constellation）
- 不做鼠标交互（吸引/排斥/爆发）
- 不做 opacity 呼吸或闪烁
- 不做粒子颜色随机化（仍只用 `<html>.dark` 决定的两套色之一）
- 不做粒子大小动画（半径仍是初始化时确定的常量）
- 不做 3D / 视差 / 透视
- 不做"鼠标视差跟随"等任何位置受鼠标影响的效果
- 不引入 tsParticles / Three.js / pixi.js 等任何粒子或 WebGL 库

## Decisions

### 决策 1：粒子状态从「绘制时随机生成」→「初始化时生成、跨帧持有」

选择：**模块内 `particles: Particle[]` 数组，在初始化函数（首次绘制或 canvas 尺寸变化时）填充，随后每帧只更新 `x/y`**

```ts
type Particle = { x: number; y: number; dx: number; dy: number; r: number }
let particles: Particle[] = []
```

原因：当前 `drawParticles` 每次都 `Math.random()` 一组新坐标，每次重画就是一次"全员瞬移"。要做平滑动画就必须让每个粒子的状态**跨帧持久**。把数组提到 effect 闭包作用域内即可，无需 useState/useRef（也无需触发 React 重渲）。

备选方案：用 `useRef<Particle[]>` 持有状态——多此一举，hook 内闭包本身就够稳，且粒子状态变化不需要触发任何 React 副作用。排除。

### 决策 2：动画驱动用 `requestAnimationFrame`，不用 `setInterval`

选择：**`requestAnimationFrame` 单循环**

原因：rAF 与浏览器刷新率对齐（60/120Hz），后台标签页自动暂停（省电、不掉帧补偿），是 Canvas 动画唯一正确做法。`setInterval(16ms)` 会和刷新率错位导致 jitter，并且在后台标签页还在烧 CPU。

### 决策 3：速度量级——10–25 px/秒（即每帧 ~0.17–0.42px @60fps）

选择：每个粒子 `dx, dy` 从 `[-0.4, 0.4] px/frame` 均匀分布中各取一个，组合速度大约 `0.17–0.57 px/frame`，对应 `10–34 px/秒`

原因：
- "缓慢"是主观词，量化下来 ~20 px/秒 在 800px 宽的 Hero 上意味着 40 秒才横穿一次，肉眼几乎察觉不到"在运动"，只感受到"活着"。
- 太快（>100 px/秒）会变成"漂雪"而非"星空"，破坏科技感。
- `[-0.4, 0.4]` 是经验值，apply 阶段视觉验收时可微调。

### 决策 4：边界环绕 vs respawn

选择：**环绕（torus）**——`x < 0 → x += w`, `x > w → x -= w`，y 同理

原因：
- 环绕在视觉上完全无突变（粒子从右消失同时从左出现），始终保持 ~80 粒子的密度。
- respawn 必须在每次出界时随机选一个新位置，会产生"凭空冒出"的视觉抖动，与"鲜活但安静"的目标相悖。
- 实现复杂度环绕略低（一个 if 范围检查），respawn 还要随机分布；环绕胜出。

### 决策 5：reduced-motion 守卫位置——effect 入口处，且 watch `change` 事件

选择：**effect 入口处早 return；额外监听 matchMedia 的 `change` 事件，运行时启用/禁用动画**

原因：
- 仅入口检测一次的话，用户在浏览过程中打开/关闭"减少动效"系统设置时不会生效（要刷新才换）。spec scenario 没强制"运行时切换"，但代价很低（几行代码），顺手做了体验更好。
- 实现：matchMedia 的 `change` 事件触发后，如果是 reduce 则 cancel rAF 并重绘一次静态点；如果取消 reduce 则重启 rAF 循环。

### 决策 6：与"主题切换重绘"机制的关系

当前 `useParticles` 用 `MutationObserver` 监听 `<html>.dark` class 变化触发重绘。动画化之后，主题切换不再需要"主动重绘"——rAF 每帧都会画，下一帧自然就用新颜色了。

选择：**仍保留 MutationObserver，但让它只更新缓存的 `fillStyle` 字符串**

原因：每帧都查询 `document.documentElement.classList.contains('dark')` 是 DOM 访问，虽然不昂贵但浪费；用 observer 在切换时刷新一个闭包变量 `currentFill`，每帧画粒子时直接用，性能最优。

```ts
let currentFill = computeFill()
const themeObserver = new MutationObserver(() => { currentFill = computeFill() })
```

## Risks / Trade-offs

- **rAF 在非活动 tab 上会被节流到 ~1Hz**：浏览器原生行为，无影响（粒子在后台没人看，省电）。
- **粒子状态丢失**：组件卸载后再挂载，粒子会被重新随机化，看上去是"瞬移"——但 Hero 在本项目里是 root 级常驻组件，正常使用不会触发；HMR 开发时可能看到，可接受。
- **rAF cleanup 漏 cancel** → 内存里多一个动画循环，组件已卸载但还在画一个不存在的 canvas（DOM 节点已 GC，canvas 是 detached）。Mitigation：cleanup 内 `cancelAnimationFrame(rafId)`，并在 rAF 回调最开始判断 `if (!canvas.isConnected) return`。
- **rAF + MutationObserver 双重监听 `<html>.class`**：MutationObserver 触发频率极低（人工切换），rAF 每帧使用缓存的 fill 字符串，二者无竞态。
- **速度量级在不同 DPR 下的视觉差异**：高 DPR 屏幕上同样的 `dx=0.3 px/frame` 看起来更慢（因为 CSS 像素和物理像素比例不同）。Mitigation：速度单位是 CSS 像素，与 DPR 解耦——drawParticles 已经 setTransform(dpr) 过。
- **窗口尺寸变化期间粒子分布拉伸/挤压**：当前 resize 触发完全重新初始化（重新随机分布）。Mitigation：可接受，spec 没要求 resize 平滑过渡。

## Migration Plan

- 单文件修改 `src/hooks/useParticles.ts`，对外 API 不变
- 无 feature flag、无 DB migration、无 rollback 复杂度
- 回滚策略：`git revert` 即可

## Open Questions

- 无（速度量级允许 apply 阶段视觉微调，无需事先定死）
