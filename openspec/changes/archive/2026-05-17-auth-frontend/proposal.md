## Why

`user-auth` 已交付完整后端鉴权 API，但 StudyPal 前端目前是无路由的纯 mock Dashboard，无法触达这些 API。本变更引入客户端路由、登录/注册页与 token 管理，让前端真正具备"登录后看到自己 Dashboard"的能力，是把 mock 数据替换为真实数据的前置条件。

## What Changes

- **BREAKING（前端入口）**：根路径 `/` 变为受保护路由——未登录访问自动跳 `/login`；当前 `App.tsx` 单页结构改为 React Router 多路由结构
- 新增 `react-router-dom` v7 依赖
- 新增 `src/api/` 目录承载 HTTP 客户端：
  - `client.ts`：fetch 封装，自动注入 `Authorization: Bearer <access>`，401 时尝试 refresh 后重试一次
  - `auth.ts`：register/login/refresh/logout 端点封装
  - `users.ts`：`getMe()` 端点封装
- 新增 token 存储与上下文：
  - `src/auth/storage.ts`：localStorage 读写 access + refresh
  - `src/auth/AuthContext.tsx`：React Context 暴露 `user / login / register / logout / loading`
  - `src/auth/useAuth.ts`：消费 hook
- 新增页面：
  - `LoginPage`（`/login`）：邮箱密码表单，错误信息展示，登录后跳 `/`
  - `RegisterPage`（`/register`）：邮箱+密码表单，密码长度≥8 前端校验，注册后自动登录并跳 `/`
- 修改现有组件：
  - `App.tsx`：改为 `<BrowserRouter>` + 路由表
  - `TopBar.tsx`：替换写死的"概览"标题为用户邮箱；增加头像（avatar_url 或 fallback）+ 登出按钮
  - `Sidebar.tsx`：底部增加用户区（邮箱缩写 + Logout 链接），保留现有菜单结构
- 新增环境变量 `VITE_API_BASE_URL`（默认 `http://localhost:8000`），让 API 客户端可配置后端地址
- Dashboard 各面板组件**保持不变**，继续消费 mock 数据（替换为真实数据属于后续变更）

## Capabilities

### New Capabilities
- `auth-frontend`: 客户端路由表、登录/注册/登出流程、token 在 localStorage 的存取、API 客户端的鉴权头注入与 401 自动 refresh、路由守卫、TopBar/Sidebar 的用户身份展示

### Modified Capabilities
- `study-dashboard`: 顶部条与侧边栏的展示行为发生改变（从静态文案 → 用户身份感知），需要 delta 更新现有 spec

## Impact

- **受影响代码**
  - `src/App.tsx`：完全重写为 Router
  - `src/components/dashboard/TopBar.tsx`：标题、头像、登出按钮
  - `src/components/dashboard/Sidebar.tsx`：底部用户区
  - `src/components/dashboard/DashboardLayout.tsx`：包装在 ProtectedRoute 内（或由路由层完成）
  - `src/main.tsx`：用 `<AuthProvider>` 包裹 `<App/>`
  - `index.html`：不变
  - 其余 Dashboard 面板组件：完全不动
- **新增代码**
  - `src/api/{client,auth,users}.ts`
  - `src/auth/{AuthContext,useAuth,storage}.ts`、`src/auth/types.ts`、`src/auth/ProtectedRoute.tsx`
  - `src/pages/LoginPage.tsx`、`src/pages/RegisterPage.tsx`
- **新增依赖**：`react-router-dom`（runtime + types）
- **新增环境变量**：`VITE_API_BASE_URL`（`.env.development` 默认 `http://localhost:8000`；GitHub Pages 部署时需指向真实后端域名）
- **构建**：Vite 不需调整；`base: '/my-website/'` 与 BrowserRouter `basename` 需配合（design 决策）
- **后端 CORS**：后端 `CORS_ORIGINS` 需含开发与生产前端 URL（不在本变更代码范围内，但需配置）

## Out-of-Scope（明确不做）

- ❌ 忘记密码 / 邮箱验证 / 修改密码 UI
- ❌ OAuth 第三方登录（GitHub / Google）
- ❌ 头像上传 UI（PATCH /api/me 已存在，但表单本期不实现）
- ❌ "记住我" 开关 / 主动登出全部设备 / 会话管理面板
- ❌ 密码强度提示组件 / 密码可见性切换之外的高级输入控件
- ❌ 国际化（仅简体中文）
- ❌ 表单 captcha / 反垃圾防刷
- ❌ Dashboard 面板数据真实化（StatsRow / DailyGoals / Trends 等仍消费 mock）
- ❌ 错误监控集成（Sentry 等）
- ❌ 端到端测试（Playwright）；本变更仅做手动验证

## 回滚方案

1. **Git 层**：在 `test-dev` 分支开发；不合入即回滚；若已合入，`git revert <merge-commit>` 删除新增文件与依赖
2. **依赖**：`npm uninstall react-router-dom` 清理
3. **localStorage 残留**：用户浏览器中可能残留 `access_token` / `refresh_token` 键——可在 README 写"清理键"说明，或代码中保留兼容性
4. **后端**：本变更不动后端代码，不需后端回滚
5. **环境变量**：删除 `VITE_API_BASE_URL` 即可
