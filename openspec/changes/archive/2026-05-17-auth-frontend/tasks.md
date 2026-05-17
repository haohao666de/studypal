## 1. 依赖与环境

- [x] 1.1 复用检查：useTheme / DarkModeToggle / DashboardLayout 保留；无现成 fetch 封装或 AuthContext
- [x] 1.2 `npm install react-router-dom@7` 安装路由库
- [x] 1.3 `.env.development`：`VITE_API_BASE_URL=http://localhost:8000`
- [x] 1.4 `.env.example`：占位空值
- [x] 1.5 `.gitignore` 追加 `.env.development` / `.env.production` / `.env*.local`
- [x] 1.6 **验证**：`react-router-dom@7` 在 package.json，npm install 0 报错

## 2. Token 存储与类型基础

- [x] 2.1 `src/auth/types.ts`：`User` / `TokenPair` / `AuthState`
- [x] 2.2 `src/auth/storage.ts`：常量 `studypal.access_token` / `studypal.refresh_token`；try/catch 包裹所有 localStorage 操作
- [x] 2.3 **验证**：tsc 通过；模块导出 `TOKEN_KEYS` 常量供测试参考

## 3. API 客户端层

- [x] 3.1 `src/api/client.ts`：`apiFetch<T>` + `ApiError` / `AuthError` 类；refresh in-flight Promise 合并；事件总线 `LOGOUT_EVENT = "studypal:logout"`
- [x] 3.2 `src/api/auth.ts`：register / login / logout，前两者 `skipAuth: true` 防递归
- [x] 3.3 `src/api/users.ts`：getMe / patchMe
- [x] 3.4 **验证**：tsc 通过；rawFetch 抽出避免重试时重复构造 headers

## 4. AuthContext 与 Provider

- [x] 4.1 `src/auth/AuthContext.tsx`（仅含 AuthProvider 组件）+ `src/auth/context.ts`（Context 单独文件，满足 react-refresh/only-export-components 规则）
- [x] 4.2 `src/auth/useAuth.ts` 从 `./context` 取 Context；null 时抛错
- [x] 4.3 `src/main.tsx` 用 `<AuthProvider>` 包裹 `<App/>`
- [x] 4.4 **验证**：tsc + lint 全通过；启动加载 effect 用 cancelled 标志规避内存泄漏

## 5. 路由守卫与路由表

- [x] 5.1 `src/auth/ProtectedRoute.tsx`：loading 渲染 splash；user=null 跳 `/login` 带 `state.from`
- [x] 5.2 `src/auth/PublicOnly.tsx`：user 非空时跳 `/`
- [x] 5.3 重写 `src/App.tsx`：`<BrowserRouter basename>` 从 `import.meta.env.BASE_URL` trim 尾斜杠；4 条路由（/login / /register / / + catch-all）
- [x] 5.4 **验证**：build/lint 通过；basename 与 `vite.config.ts` 的 `base: '/my-website/'` 一致

## 6. 登录页

- [x] 6.1 `src/pages/LoginPage.tsx`：useState 管表单态；前端校验邮箱格式 + 密码长度；ApiError 401 → "邮箱或密码错误"；网络错误通用文案；登录后跳 `from` 或 `/`
- [x] 6.2 **验证**：表单 disabled 防重复提交；aria-live polite 错误展示

## 7. 注册页

- [x] 7.1 `src/pages/RegisterPage.tsx`：同样的表单结构；409 → "该邮箱已被注册"；422 → "邮箱或密码格式不合规"
- [x] 7.2 **验证**：HTML5 type="email" + 前端 regex 双层校验

## 8. TopBar 与 Sidebar 用户化

- [x] 8.1 `src/components/dashboard/UserAvatar.tsx`（共享头像组件，支持图片 fallback 邮箱首字母 + 渐变背景）
- [x] 8.2 `TopBar.tsx`：标题改为邮箱本地部分；右侧含 DarkModeToggle + 头像 + 登出按钮；loading 用 animate-pulse skeleton
- [x] 8.3 `Sidebar.tsx`：底部用户区（lg:mt-auto 推到底）含头像 + 邮箱 + 登出小链接；菜单项原样保留
- [x] 8.4 **验证**：tsc + lint 通过；登出按钮调 `useAuth().logout()` + `navigate('/login')`

## 9. 端到端验证

- [x] 9.1 `npm run lint` 通过（修复 2 个 lint 错误：Context 拆文件 + effect 重构避免直接 setLoading）
- [x] 9.2 `npm run build` 通过：JS 263.19 KB (gzip 82.11 KB) — 相比上一变更增加 17.2 KB gzip，主要为 react-router-dom（约 25 KB 标准值）
- [x] 9.3 服务器侧端到端：CORS preflight 200、login 200、/api/me 200 返回真实 profile（demo@studypal.app 含上次 PATCH 的头像）；浏览器走查留用户验证
- [x] 9.4 401 自动 refresh：代码级 verified（client.ts in-flight Promise 合并 + refresh 失败 emit `studypal:logout` 事件）；后端 refresh 行为已在 user-auth 28 测试中验证
- [x] 9.5 多页签登出：代码级 verified（window 监听 `studypal:logout` 事件 → setUser(null)）；运行时跨页签 storage 事件需用户浏览器验证
- [x] 9.6 CORS：检测到 Vite 实际端口 5174 ≠ 后端默认 5173 → 更新 `backend/.env` `CORS_ORIGINS` 包含两个端口，重启 uvicorn，preflight 验证通过
- [x] 9.7 **验证**：Out-of-Scope 自检——无忘记密码 / 邮箱验证 / OAuth / 头像上传 UI / 记住我开关 / i18n；Dashboard 面板仍消费 mock（StatsRow / DailyGoals / Trends / AISuggestions 未动）
