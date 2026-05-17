## Context

`user-auth` 后端 API 已交付（6 端点，详见其归档 design）。当前前端 `App.tsx` 是单页直渲染的 Dashboard，无路由、无 fetch、无身份概念。

复用基线：
- `DarkModeToggle` + `useTheme` 暗色体系
- `DashboardLayout` / `Sidebar` / `TopBar` 现有结构
- Tailwind v4 + dark 变体
- Vite 8 + TypeScript

约束：
- 首屏 < 2 秒（路由库与 Context 不应显著增重）
- GitHub Pages 部署：`vite.config.ts` 的 `base: '/my-website/'` 与 `BrowserRouter` `basename` 必须一致
- 单文件命名：组件 PascalCase、API 端点 kebab-case、ts 模块文件按职责命名

## Goals / Non-Goals

**Goals**：
- 三条核心路由（`/login` / `/register` / `/`）走通，覆盖 spec 全部 scenarios
- API 客户端做到"业务代码不感知 401"——单点 refresh 重试由客户端层处理
- 用户态全局唯一来源（AuthContext），其他组件只 read
- localStorage key 命名空间化（`studypal.*` 前缀），避免与未来其它前端项目冲突

**Non-Goals**：
- 不做服务端渲染（无 SSR）
- 不做 PWA / 离线模式
- 不做端到端测试自动化（仅手动 + 现有单元测试）
- 不做 Dashboard 面板数据真实化（仍消费 mock）
- 不做头像上传 UI

## Decisions

### 决策 1：路由库选型——react-router-dom v7

**对比**：

| 选项 | 体积 | 学习成本 | 与 base path 配合 |
|------|------|---------|------------------|
| react-router-dom v7 | ~25 KB gzipped | 低（生态熟） | `<BrowserRouter basename>` 简单 |
| TanStack Router | ~30 KB gzipped | 中（类型驱动新概念） | `basepath` 配置 |
| Wouter | ~2 KB | 低（API 极简） | 需自包 base 处理 |

**选 react-router-dom v7**。理由：生态最广，文档最熟，对现阶段功能足够；体积可接受；后续若引入 loaders / data router 可平滑升级。

### 决策 2：目录结构

```
src/
├── App.tsx                       ◀── 重写为 <BrowserRouter> + <Routes>
├── main.tsx                      ◀── 用 <AuthProvider> 包裹 <App/>
├── api/                          ◀── 新增
│   ├── client.ts                 # fetch 封装 + 401 自动 refresh
│   ├── auth.ts                   # register / login / refresh / logout
│   └── users.ts                  # getMe / patchMe
├── auth/                         ◀── 新增
│   ├── AuthContext.tsx           # Provider + Context
│   ├── useAuth.ts                # 消费 hook
│   ├── storage.ts                # localStorage 读写（命名空间化）
│   ├── ProtectedRoute.tsx        # 路由守卫
│   └── types.ts                  # User / TokenPair / AuthState
├── pages/                        ◀── 新增
│   ├── LoginPage.tsx
│   └── RegisterPage.tsx
├── components/
│   ├── DarkModeToggle.tsx        (复用)
│   └── dashboard/                (现有，TopBar/Sidebar 修改)
├── hooks/                        (现有)
└── data/study/                   (现有，本变更不动)
```

组件依赖图：

```
                  main.tsx
                     │
              ┌──────▼──────┐
              │ AuthProvider│ ◀── 启动时调 getMe()
              └──────┬──────┘
                     │
                  <App/>
                     │
              ┌──────▼──────┐
              │ BrowserRouter│
              └──────┬──────┘
                     │
        ┌────────────┼────────────┐
        ▼            ▼            ▼
   /login        /register       /
   LoginPage    RegisterPage   ProtectedRoute
                                   │
                                   ▼
                              DashboardLayout
                                   │
                          ┌────────┼────────┐
                          ▼        ▼        ▼
                       Sidebar  TopBar   <Outlet/>
                          │       │
                     (user area) (email + logout)
                          ▲       ▲
                          └───────┴── useAuth()

   api/client.ts ── 被所有 api/* 复用
                 ── 读 storage / 写 storage（401 时）
                 ── 触发 logout（refresh 也失败时）
```

### 决策 3：localStorage 键命名空间

| 键 | 内容 |
|---|---|
| `studypal.access_token` | JWT 字符串 |
| `studypal.refresh_token` | 不透明 token 字符串 |
| `theme` | 已存在（暗色模式），不动 |

读写**只通过** `src/auth/storage.ts`，禁止其他文件直接访问 localStorage。

**为什么 localStorage 而非 cookie**：
- 项目无 SSR，无 CSRF 担忧
- httpOnly cookie 需要后端 Set-Cookie + same-site 协调，本变更范围内不动后端
- 已接受 XSS 风险（项目无第三方脚本注入面）

### 决策 4：API 客户端（401 自动 refresh）

`src/api/client.ts` 暴露 `apiFetch(path, init?)`。核心流程：

```
apiFetch(path, init)
   │
   ▼
注入 Authorization: Bearer <access> (若有)
   │
   ▼
fetch(`${BASE}${path}`, init)
   │
   ├── 200~299 ──▶ 返回 response
   ├── 401 + 未重试过 ──▶ 调用 /api/auth/refresh
   │                       │
   │                       ├── 成功 ──▶ 更新 storage，原请求带新 access 重试一次
   │                       └── 失败 ──▶ 清空 storage + 调度 logout，抛错
   ├── 401 + 已重试过 ──▶ 抛错（不再 refresh）
   └── 其他错误 ──▶ 抛 ApiError
```

**关键约束**：
- 同一时刻多并发 401 触发的 refresh **必须合并**（用一个 in-flight Promise，避免 token 旋转竞态）
- refresh 失败的"清空 + 跳 /login"动作通过事件总线（`window.dispatchEvent(new Event('auth:logout'))`）触发，避免 client.ts 直接 import React/router

`AuthContext` 监听该事件实现 logout 副作用。

### 决策 5：AuthContext 形状

```typescript
type AuthState = {
  user: User | null
  loading: boolean
  login: (email, password) => Promise<void>
  register: (email, password) => Promise<void>
  logout: () => Promise<void>
  refreshUser: () => Promise<void>  // 手动重拉 /me，PATCH avatar 后用得到
}
```

启动逻辑：
1. AuthProvider 挂载 → 从 storage 读 access_token
2. 有 → 调 `getMe()`：成功设 `user`，失败让 client.ts 自动 refresh；refresh 仍失败 → user=null + 清 storage
3. 无 → `user=null`，`loading=false`
4. 全程 `loading=true`，结束后置 false

监听全局 `auth:logout` 事件 → 内部清 user 并跳转。

### 决策 6：路由表与守卫

```
<BrowserRouter basename="/my-website">
  <Routes>
    <Route path="/login" element={<PublicOnly><LoginPage/></PublicOnly>} />
    <Route path="/register" element={<PublicOnly><RegisterPage/></PublicOnly>} />
    <Route path="/" element={<ProtectedRoute><DashboardLayout>...</DashboardLayout></ProtectedRoute>} />
    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes>
</BrowserRouter>
```

- `ProtectedRoute`：`user === null && !loading` → `<Navigate to="/login" state={{from}}/>`
- `PublicOnly`：`user !== null` → `<Navigate to="/" replace/>`
- loading 期间渲染统一的 splash（避免闪烁 login → dashboard）

### 决策 7：表单与错误展示

- 不引入 react-hook-form / formik——`useState` 三五个字段足够
- 错误信息来源优先级：
  1. 前端字段校验（如邮箱格式、密码长度）
  2. API 返回的 `detail` 字段（401 / 409 / 422）
  3. 网络错误的通用文案
- 错误用 Tailwind `text-rose-600 dark:text-rose-400` 展示在表单下方，伴 `aria-live="polite"`

### 决策 8：环境变量与 base path

- `.env.development`：`VITE_API_BASE_URL=http://localhost:8000`
- `.env.production`：本变更不实际填，但占位以引导部署者
- `vite.config.ts` 的 `base: '/my-website/'` 与 `BrowserRouter basename` 必须 join 一致；统一从 `import.meta.env.BASE_URL` 读取并 trim 尾部斜杠

### 决策 9：CORS 提醒

后端 `.env` 中 `CORS_ORIGINS` 必须包含 `http://localhost:5173`（dev）与 `http://localhost:5174`（备用）。当前后端已配置 `http://localhost:5173`——本变更范围内**不改后端**，但 tasks.md 会包含一步"提醒用户：若端口非 5173 需调整后端 CORS"。

### 决策 10：测试策略

- 不引入 Vitest（避免范围蔓延）；现有项目无前端测试基线
- 验证手段：
  - `npm run build` 通过
  - `npm run lint` 通过
  - 手动走查 spec 全部 18 个 scenarios（含 4 条受保护路由 + token 过期 + refresh 旋转）
  - DevTools Network 验证 401 → refresh → 200 链路

## Risks / Trade-offs

- **[风险] XSS 偷取 localStorage 中的 token** → 项目无第三方 script，已接受；后续可迁 httpOnly cookie，但需后端协调
- **[风险] BrowserRouter basename 配错导致路由 404** → 用 `import.meta.env.BASE_URL` 统一来源，避免硬编码
- **[风险] 401 refresh 并发竞态** → 用 in-flight Promise 合并，已写进决策 4
- **[风险] refresh 旋转后旧 access 仍被某些 in-flight 请求使用** → 接受。新 access 在下次请求时自然替换；in-flight 用旧 access 若已被服务端记录就成功，否则会触发又一次 refresh（但因 already-rotated 会失败，导致用户被登出）。可在 follow-up 变更里做请求队列优化
- **[权衡] 不引入 TanStack Query** → 缓存/请求去重/失效都要手写；可接受，因为本变更后续不再扩张数据接入面（数据真实化属于另一变更）
- **[权衡] 启动时一次 `/api/me`** → 多一次首屏请求；可接受，因为 React Suspense 还没引入，简单的 loading splash 体验已足够

## Migration Plan

**开发流程**：
1. `npm install react-router-dom@7`
2. 按 tasks Phase 顺序实现
3. `npm run dev`，配合 `cd backend && uvicorn app.main:app` 联调
4. 手动走查 spec scenarios
5. `npm run build` 验证产物

**部署**：本变更不实际部署。但当部署到 GitHub Pages 时：
1. 前端 `.env.production` 设 `VITE_API_BASE_URL=https://<your-backend-host>`
2. 后端 `CORS_ORIGINS` 加入 `https://<user>.github.io`
3. `npm run deploy`（已有的 gh-pages 脚本）

**回滚**：详见 proposal。

## Open Questions

- **多页签 storage 事件同步**：spec 中"多页签同步"场景较弱（依赖下次交互），是否需更激进的实时刷新？倾向不做，因为是 UX 边缘情况；记为后续变更
- **/api/me 启动时被 refresh 触发一次额外请求**：可接受，但首屏会多一个 RTT。若后续追求极致首屏可缓存 user 到 localStorage（with TTL）——属优化，不属正确性
- **暗色 splash 时的样式来源**：loading 期间页面背景该用什么色？倾向直接用 `bg-slate-50 dark:bg-slate-950`（与 Dashboard 一致），避免主题闪烁
