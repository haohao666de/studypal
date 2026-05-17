# auth-frontend Specification

## Purpose
TBD - created by archiving change auth-frontend. Update Purpose after archive.
## Requirements
### Requirement: 客户端路由
应用 SHALL 使用客户端路由暴露至少三条路由：`/login`、`/register`、`/`（Dashboard）。BrowserRouter SHALL 使用与 Vite `base` 一致的 `basename`。

#### Scenario: 路由跳转不刷新页面
- **GIVEN** 用户已在 `/login`
- **WHEN** 用户点击"注册"链接
- **THEN** URL SHALL 变为 `/register`
- **AND** 浏览器 SHALL NOT 触发整页刷新

#### Scenario: 未知路径
- **WHEN** 用户访问未注册的路径（如 `/foo`）
- **THEN** 路由 SHALL 渲染回退页或重定向到 `/`

---

### Requirement: 登录页
`/login` SHALL 提供邮箱+密码表单。表单 SHALL 调用 `POST /api/auth/login`，成功后 SHALL 持久化 access + refresh token 并跳转到 `/`。

#### Scenario: 成功登录
- **GIVEN** 后端有账号 `demo@studypal.app` / `StudyPalDemo2026`
- **WHEN** 用户在 `/login` 填入正确凭证并提交
- **THEN** localStorage SHALL 写入 access_token 与 refresh_token
- **AND** URL SHALL 跳转到 `/`
- **AND** Dashboard SHALL 渲染（即 ProtectedRoute 放行）

#### Scenario: 凭证错误
- **WHEN** 用户提交错误密码
- **THEN** 页面 SHALL 在表单下方显示错误提示文案
- **AND** localStorage SHALL NOT 写入任何 token
- **AND** URL SHALL 停留在 `/login`

#### Scenario: 表单字段不合规
- **WHEN** 用户提交空邮箱或长度 < 8 的密码
- **THEN** 提交按钮 SHALL 阻止请求（前端校验）
- **AND** 表单 SHALL 显示字段级错误文案

#### Scenario: 后端不可达
- **WHEN** 后端 API 不可达（网络错误或 5xx）
- **THEN** 页面 SHALL 显示通用错误提示
- **AND** 用户 SHALL 能在网络恢复后重试

---

### Requirement: 注册页
`/register` SHALL 提供邮箱+密码表单。表单 SHALL 调用 `POST /api/auth/register`，成功后 SHALL 自动登录并跳转到 `/`。

#### Scenario: 成功注册
- **WHEN** 用户在 `/register` 填入合法邮箱与 ≥ 8 字符密码并提交
- **THEN** localStorage SHALL 写入 access_token 与 refresh_token
- **AND** URL SHALL 跳转到 `/`

#### Scenario: 邮箱已注册
- **GIVEN** 后端已有该邮箱账号
- **WHEN** 用户用相同邮箱注册
- **THEN** 页面 SHALL 显示"该邮箱已被注册"提示
- **AND** localStorage SHALL NOT 写入 token

#### Scenario: 密码长度不足
- **WHEN** 用户提交长度 < 8 的密码
- **THEN** 提交按钮 SHALL 阻止请求
- **AND** 表单 SHALL 显示密码长度提示

---

### Requirement: Token 存储与读取
应用 SHALL 在 localStorage 用 `studypal.access_token` 与 `studypal.refresh_token` 键存取 token。任何能影响认证状态的写入 SHALL 通过统一的 storage 模块。

#### Scenario: 登录后写入
- **WHEN** 任意鉴权流程（login/register/refresh）成功获得 TokenPair
- **THEN** access_token 与 refresh_token SHALL 写入对应 localStorage 键

#### Scenario: 登出后清空
- **WHEN** 用户触发登出
- **THEN** 两个键 SHALL 从 localStorage 删除

#### Scenario: 多页签同步
- **WHEN** 用户在页签 A 登出
- **THEN** 同源页签 B 监听到 storage 事件后 SHALL 在下一次受保护页面交互时重定向到 `/login`

---

### Requirement: 路由守卫
`/` 与任何未来标记为 protected 的路由 SHALL 被守卫包裹：访问前 SHALL 检查 access_token 是否存在；不存在则 SHALL 重定向到 `/login` 并保留 `from` 来源供登录后回跳。

#### Scenario: 未登录访问受保护路由
- **GIVEN** localStorage 无 access_token
- **WHEN** 用户访问 `/`
- **THEN** URL SHALL 被重定向到 `/login`
- **AND** Dashboard 内容 SHALL NOT 渲染

#### Scenario: 登录后回跳来源
- **GIVEN** 用户从 `/` 被弹回 `/login`
- **WHEN** 用户登录成功
- **THEN** URL SHALL 跳回 `/`（来源路径）

#### Scenario: 已登录访问 /login 或 /register
- **GIVEN** localStorage 已有有效 access_token
- **WHEN** 用户访问 `/login`
- **THEN** 路由 SHALL 重定向到 `/`

---

### Requirement: API 客户端与 401 自动 refresh
所有调用受保护后端端点的请求 SHALL 经统一的 fetch 封装，自动注入 `Authorization: Bearer <access>` 头。当后端返回 401 时，客户端 SHALL 尝试一次 refresh：成功则用新 access 重试原请求；失败则清空 token 并触发登出。

#### Scenario: 访问 token 有效
- **WHEN** 客户端用未过期 access_token 调用 `/api/me`
- **THEN** 请求 SHALL 直接返回 200，不触发 refresh

#### Scenario: Access 过期但 refresh 有效
- **GIVEN** access_token 已过期，refresh_token 仍有效
- **WHEN** 客户端首次调用 `/api/me` 返回 401
- **THEN** 客户端 SHALL 调用 `/api/auth/refresh`
- **AND** 收到新 TokenPair 后 SHALL 写入 localStorage 并用新 access 重试原请求
- **AND** 重试 SHALL 返回 200

#### Scenario: Refresh 也失败
- **GIVEN** access 与 refresh 都已失效
- **WHEN** 客户端调用受保护端点
- **THEN** 客户端 SHALL 清空 localStorage 中的两个 token 键
- **AND** 应用 SHALL 重定向到 `/login`

#### Scenario: 同一请求只重试一次
- **WHEN** 重试后的请求仍返回 401
- **THEN** 客户端 SHALL NOT 再次 refresh
- **AND** 错误 SHALL 抛给调用方处理

---

### Requirement: 用户态 Context
应用 SHALL 在根处提供 `AuthContext`，向后代组件暴露 `user / loading / login / register / logout` 五个能力，避免每个组件单独 fetch `/api/me`。

#### Scenario: 应用启动加载用户
- **GIVEN** localStorage 已存在 access_token
- **WHEN** 应用启动
- **THEN** AuthProvider SHALL 自动调用 `GET /api/me` 拉取用户信息
- **AND** `loading` SHALL 在请求期间为 true，请求结束后为 false
- **AND** 后代组件通过 `useAuth()` SHALL 能拿到 `user`

#### Scenario: 启动时 token 失效
- **GIVEN** localStorage 中的 access 与 refresh 均失效
- **WHEN** 应用启动调用 `/api/me`
- **THEN** AuthProvider SHALL 清空 token 并设 `user = null`
- **AND** 路由守卫 SHALL 将受保护路由重定向到 `/login`

#### Scenario: 登出动作
- **WHEN** 调用 `useAuth().logout()`
- **THEN** 客户端 SHALL 调用 `POST /api/auth/logout`（best-effort，失败不阻塞）
- **AND** 本地 token SHALL 被清空
- **AND** `user` SHALL 被设为 null
- **AND** URL SHALL 跳转到 `/login`

