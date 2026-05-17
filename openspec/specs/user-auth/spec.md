# user-auth Specification

## Purpose
TBD - created by archiving change user-auth. Update Purpose after archive.
## Requirements
### Requirement: 用户注册
系统 SHALL 提供 `POST /api/auth/register` 端点，接受邮箱与密码，创建账号并返回 access + refresh token 对。密码 SHALL 以 argon2 哈希形式存储。

#### Scenario: 成功注册
- **GIVEN** 邮箱 `alice@example.com` 未被注册
- **WHEN** 客户端 POST `/api/auth/register` 携带 `{"email":"alice@example.com","password":"strongpass1"}`
- **THEN** 响应 SHALL 为 `201 Created`
- **AND** 响应体 SHALL 包含 `access_token`、`refresh_token`、`token_type="bearer"`、`expires_in`
- **AND** 数据库 `users` 表 SHALL 新增一行，`password_hash` 字段 SHALL NOT 等于明文密码

#### Scenario: 邮箱已注册
- **GIVEN** 邮箱 `alice@example.com` 已存在
- **WHEN** 客户端再次以相同邮箱注册
- **THEN** 响应 SHALL 为 `409 Conflict`

#### Scenario: 邮箱格式不合规
- **WHEN** 客户端 POST 注册携带 `{"email":"not-an-email","password":"strongpass1"}`
- **THEN** 响应 SHALL 为 `422 Unprocessable Entity`
- **AND** 响应体 SHALL 列出字段级错误信息

#### Scenario: 密码长度不足
- **WHEN** 客户端 POST 注册携带 `password` 长度 < 8
- **THEN** 响应 SHALL 为 `422 Unprocessable Entity`

---

### Requirement: 用户登录
系统 SHALL 提供 `POST /api/auth/login` 端点，校验邮箱密码并返回 token 对。错误信息 SHALL NOT 区分"邮箱不存在"与"密码错误"。

#### Scenario: 成功登录
- **GIVEN** 用户 `alice@example.com` 已注册且密码哈希匹配
- **WHEN** 客户端 POST `/api/auth/login` 携带正确凭证
- **THEN** 响应 SHALL 为 `200 OK`
- **AND** 响应体 SHALL 包含新的 access_token 与 refresh_token

#### Scenario: 密码错误
- **GIVEN** 用户 `alice@example.com` 已存在
- **WHEN** 客户端用错误密码登录
- **THEN** 响应 SHALL 为 `401 Unauthorized`

#### Scenario: 邮箱不存在
- **GIVEN** 邮箱 `ghost@example.com` 未注册
- **WHEN** 客户端尝试以该邮箱登录
- **THEN** 响应 SHALL 为 `401 Unauthorized`
- **AND** 响应体 `detail` 字符串 SHALL 与"密码错误"场景的 `detail` 完全相等

---

### Requirement: Access Token 鉴权
受保护端点 SHALL 校验 `Authorization: Bearer <access_token>` 头，并通过/拒绝请求。校验失败 SHALL 返回 `401 Unauthorized` 与 `WWW-Authenticate: Bearer` 响应头。

#### Scenario: 有效 token 通过
- **GIVEN** 客户端持有未过期的 access_token
- **WHEN** 携带 `Authorization: Bearer <token>` 访问受保护端点
- **THEN** 服务 SHALL 解析出 user_id 并继续处理请求

#### Scenario: 缺失 Authorization 头
- **WHEN** 客户端未带 Authorization 头访问受保护端点
- **THEN** 响应 SHALL 为 `401 Unauthorized`
- **AND** 响应 SHALL 包含 `WWW-Authenticate: Bearer` 头

#### Scenario: Token 过期
- **GIVEN** access_token 的 `exp` 早于当前时间
- **WHEN** 客户端用该 token 访问受保护端点
- **THEN** 响应 SHALL 为 `401 Unauthorized`

#### Scenario: Token 签名无效
- **WHEN** 客户端携带签名不匹配 `JWT_SECRET` 的 token
- **THEN** 响应 SHALL 为 `401 Unauthorized`

---

### Requirement: Token 刷新与旋转
系统 SHALL 提供 `POST /api/auth/refresh` 端点，接受 refresh_token 并返回新的 token 对；同一时刻每个 refresh_token SHALL 仅可成功使用一次（旋转）。

#### Scenario: 成功刷新
- **GIVEN** 客户端持有有效的 refresh_token R1
- **WHEN** POST `/api/auth/refresh` 携带 R1
- **THEN** 响应 SHALL 为 `200 OK` 并返回新 access_token 与新 refresh_token R2
- **AND** R1 在 `refresh_tokens` 表中 SHALL 被标记为 revoked（`revoked_at` 非空）

#### Scenario: refresh_token 已过期
- **GIVEN** refresh_token 的 `expires_at` 早于当前时间
- **WHEN** 客户端用该 token 调用 refresh
- **THEN** 响应 SHALL 为 `401 Unauthorized`

#### Scenario: refresh_token 已撤销
- **GIVEN** refresh_token 的 `revoked_at` 非空
- **WHEN** 客户端用该 token 调用 refresh
- **THEN** 响应 SHALL 为 `401 Unauthorized`

#### Scenario: 伪造或未知的 refresh_token
- **WHEN** 客户端用未在 `refresh_tokens` 表中的字符串调用 refresh
- **THEN** 响应 SHALL 为 `401 Unauthorized`

---

### Requirement: 登出与 Token 撤销
系统 SHALL 提供 `POST /api/auth/logout` 端点，撤销指定 refresh_token。

#### Scenario: 成功登出
- **GIVEN** 客户端持有有效 access_token 与 refresh_token R
- **WHEN** POST `/api/auth/logout` 携带 Bearer access 与 body `{"refresh_token": R}`
- **THEN** 响应 SHALL 为 `204 No Content`
- **AND** R 的 `revoked_at` SHALL 被写入当前时间
- **AND** 后续用 R 调用 refresh SHALL 返回 `401`

#### Scenario: 未认证登出
- **WHEN** 客户端不带 Authorization 头调用 logout
- **THEN** 响应 SHALL 为 `401 Unauthorized`

---

### Requirement: 密码存储安全
系统 SHALL 仅以 argon2 哈希形式存储用户密码，且任何 API 响应 SHALL NOT 返回 password 或 password_hash 字段。

#### Scenario: DB 中不存明文
- **WHEN** 注册或登录后查询 `users` 表
- **THEN** `password_hash` 字段 SHALL 以 argon2 标识符（`$argon2id$`、`$argon2i$` 或 `$argon2d$`）开头
- **AND** 明文密码 SHALL NOT 出现在任何持久化字段中

#### Scenario: 响应不泄露 hash
- **WHEN** 客户端调用任何返回用户对象的端点（register / login / `/me`）
- **THEN** 响应体 SHALL NOT 包含 `password` 或 `password_hash` 键

