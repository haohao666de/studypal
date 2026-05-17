# user-profile Specification

## Purpose
TBD - created by archiving change user-auth. Update Purpose after archive.
## Requirements
### Requirement: 读取当前用户 Profile
系统 SHALL 提供 `GET /api/me` 端点，返回 Bearer access_token 对应用户的 Profile。

#### Scenario: 已认证获取 Profile
- **GIVEN** 客户端持有有效 access_token，对应用户 `alice@example.com`
- **WHEN** GET `/api/me` 携带 `Authorization: Bearer <token>`
- **THEN** 响应 SHALL 为 `200 OK`
- **AND** 响应体 SHALL 包含字段：`id`、`email`、`avatar_url`、`streak_days`、`level`、`created_at`
- **AND** 响应体 SHALL NOT 包含 `password` 或 `password_hash`

#### Scenario: 未认证
- **WHEN** GET `/api/me` 不带 Authorization 头
- **THEN** 响应 SHALL 为 `401 Unauthorized`

---

### Requirement: 更新头像
系统 SHALL 提供 `PATCH /api/me` 端点，允许已认证用户更新 `avatar_url`。本端点 SHALL NOT 允许更新 `email`、`streak_days`、`level`、`password`。

#### Scenario: 成功更新 avatar
- **GIVEN** 客户端持有有效 access_token
- **WHEN** PATCH `/api/me` 携带 `{"avatar_url":"https://example.com/a.png"}`
- **THEN** 响应 SHALL 为 `200 OK`
- **AND** 响应体 `avatar_url` SHALL 等于提交的值
- **AND** 数据库 `users.avatar_url` SHALL 被持久化为提交的值

#### Scenario: 清空 avatar
- **GIVEN** 用户当前有 avatar_url
- **WHEN** PATCH `/api/me` 携带 `{"avatar_url": null}`
- **THEN** 响应 SHALL 为 `200 OK`
- **AND** 响应体 `avatar_url` SHALL 为 null

#### Scenario: avatar URL 格式不合规
- **WHEN** PATCH `/api/me` 携带 `{"avatar_url": "not a url"}`
- **THEN** 响应 SHALL 为 `422 Unprocessable Entity`

#### Scenario: 尝试更新受限字段
- **WHEN** PATCH `/api/me` 携带 `email`、`level`、`streak_days`、`password` 等本规范未声明可写的字段
- **THEN** 响应 SHALL 为 `422 Unprocessable Entity`
- **AND** 数据库中对应字段值 SHALL 保持原值

#### Scenario: 未认证
- **WHEN** PATCH `/api/me` 不带 Authorization 头
- **THEN** 响应 SHALL 为 `401 Unauthorized`

---

### Requirement: Profile 字段默认值
系统 SHALL 在用户注册时为 `streak_days` 设置默认值 0，为 `level` 设置默认值 1，为 `avatar_url` 设置默认值 null。

#### Scenario: 新注册用户默认值
- **GIVEN** 用户 `alice@example.com` 通过 `POST /api/auth/register` 创建
- **WHEN** 该用户调用 `GET /api/me`
- **THEN** 响应体 `streak_days` SHALL 为 `0`
- **AND** 响应体 `level` SHALL 为 `1`
- **AND** 响应体 `avatar_url` SHALL 为 `null`

#### Scenario: streak_days 与 level 只读
- **GIVEN** 用户的 streak_days = 0、level = 1
- **WHEN** 客户端通过本规范定义的任何 API 端点尝试修改 `streak_days` 或 `level`
- **THEN** 数据库中这两个字段 SHALL 保持初值
- **AND** 本规范定义的 API SHALL NOT 接受 `streak_days` 或 `level` 作为可写参数

