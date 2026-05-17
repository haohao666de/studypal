# learning-analytics Specification

## Purpose
学习会话采集与聚合：从 ai-chat 等来源接收用户学习会话，向 Dashboard 提供统计、趋势、日历、成就四类聚合数据；按 user_id 隔离。

## Requirements

### Requirement: 学习会话写入
后端 SHALL 在 `study_sessions` 表中按 `(user_id, duration_seconds, topic, source, created_at)` 字段记录学习会话。本变更不暴露 HTTP 写入端点，写入由后端服务内部调用（典型来源：ai-chat 完成 assistant 回复时的 hook）。

#### Scenario: 服务内调用写入成功
- **GIVEN** user_id=42 已存在
- **WHEN** 后端调用 `analytics_service.record_session(user_id=42, duration_seconds=1200, topic="React hooks", source="ai_chat")`
- **THEN** `study_sessions` 表 SHALL 新增一行，`source="ai_chat"`、`created_at` 为当前时间
- **AND** 函数 SHALL 返回新行的 id

#### Scenario: duration 非法
- **WHEN** `record_session` 被传入 `duration_seconds=-5`
- **THEN** 函数 SHALL 抛出 `ValueError`
- **AND** `study_sessions` 表 SHALL NOT 新增任何行

#### Scenario: user_id 不存在
- **GIVEN** user_id=9999 在 `users` 表中不存在
- **WHEN** `record_session(user_id=9999, ...)` 被调用
- **THEN** 函数 SHALL 抛出外键约束错误
- **AND** `study_sessions` 表 SHALL NOT 新增行

---

### Requirement: 统计卡片聚合端点
系统 SHALL 提供 `GET /api/analytics/stats` 端点，返回当前用户的 4 张统计卡片数据（`total_hours` / `streak_days` / `sessions_week` / `unlocked_achievements`），每张卡片含 `value`、`unit`、`trend`（与上一周期差值）。

#### Scenario: 已认证用户查询
- **GIVEN** user 持有有效 access_token，且 `study_sessions` 表中本周有 18 行、上周有 20 行
- **WHEN** GET `/api/analytics/stats` 携带 `Authorization: Bearer <token>`
- **THEN** 响应 SHALL 为 `200 OK`
- **AND** `cards` 数组 SHALL 含 4 个元素，`id` 分别为上述 4 项
- **AND** `sessions_week.value` SHALL 等于 18，`trend` SHALL 等于 -2

#### Scenario: 用户无学习数据
- **GIVEN** user 已注册但 `study_sessions` 无记录
- **WHEN** GET `/api/analytics/stats`
- **THEN** 响应 SHALL 为 `200 OK`
- **AND** 4 张卡片的 `value` SHALL 为 `0`，`trend` SHALL 为 `null`

#### Scenario: 未认证
- **WHEN** GET `/api/analytics/stats` 不带 Authorization 头
- **THEN** 响应 SHALL 为 `401 Unauthorized`
- **AND** 响应 SHALL 包含 `WWW-Authenticate: Bearer` 头

#### Scenario: 跨用户隔离
- **GIVEN** user A 与 user B 均有学习数据
- **WHEN** user A 携带自己的 token 调用 GET `/api/analytics/stats`
- **THEN** 响应中的聚合值 SHALL 仅来自 `study_sessions.user_id = A.id` 的行
- **AND** 不 SHALL 包含 user B 的任何数据

---

### Requirement: 趋势图端点
系统 SHALL 提供 `GET /api/analytics/trends?range=week|month` 端点，返回按日期聚合的 `duration_seconds` 点列；后端 SHALL 把缺失日期补齐为 0。

#### Scenario: 周视图
- **WHEN** GET `/api/analytics/trends?range=week` 由已认证用户调用
- **THEN** 响应 SHALL 为 `200 OK`
- **AND** `points` SHALL 含 7 个元素，按日期升序，覆盖今天倒数第 6 天到今天
- **AND** 每个元素 SHALL 含 `date`（YYYY-MM-DD）与 `duration_seconds`（整数）

#### Scenario: 月视图
- **WHEN** GET `/api/analytics/trends?range=month`
- **THEN** `points` SHALL 含 30 个元素

#### Scenario: 日期无数据补 0
- **GIVEN** 用户最近 7 天仅 `2026-05-15` 一天有 3600s 学习数据
- **WHEN** GET `/api/analytics/trends?range=week`
- **THEN** `2026-05-15` 对应点 `duration_seconds=3600`
- **AND** 其余 6 个点的 `duration_seconds` SHALL 为 `0`

#### Scenario: 非法 range
- **WHEN** GET `/api/analytics/trends?range=year`
- **THEN** 响应 SHALL 为 `422 Unprocessable Entity`
- **AND** 响应体 SHALL 指明 `range` 字段的允许值

---

### Requirement: 日历端点
系统 SHALL 提供 `GET /api/analytics/calendar` 端点，返回最近 12 周（84 天）每日学习时长与对应强度等级（0–4），用于热力图渲染。强度阈值 SHALL 为：0=0、1=(0,15min]、2=(15min,1h]、3=(1h,3h]、4=>3h。

#### Scenario: 已认证用户拉取
- **WHEN** GET `/api/analytics/calendar` 由已认证用户调用
- **THEN** 响应 SHALL 为 `200 OK`
- **AND** `days` SHALL 含 84 个元素，按日期升序，覆盖今天倒数第 83 天到今天
- **AND** 每个元素 SHALL 含 `date`、`duration_seconds`、`intensity`（整数 0–4）

#### Scenario: 强度等级正确
- **GIVEN** 某日 `duration_seconds=2400`（40 分钟）
- **WHEN** 在响应中查找该日
- **THEN** 该日的 `intensity` SHALL 等于 `2`

#### Scenario: 数据为空
- **GIVEN** user 无任何学习记录
- **WHEN** GET `/api/analytics/calendar`
- **THEN** 响应仍 SHALL 含 84 个元素
- **AND** 全部元素的 `duration_seconds=0`、`intensity=0`

#### Scenario: 未认证
- **WHEN** GET `/api/analytics/calendar` 不带 Authorization 头
- **THEN** 响应 SHALL 为 `401 Unauthorized`

---

### Requirement: 成就系统端点
系统 SHALL 提供 `GET /api/analytics/achievements` 端点，返回当前用户的成就清单（含未解锁项）；调用过程中 SHALL 同步触发解锁评估，新满足阈值的成就 SHALL 写入 `user_achievements` 并在响应中标记为 `unlocked: true`。

#### Scenario: 首次解锁成就
- **GIVEN** user 累计完成 1 次 `study_sessions`，成就 `first_steps`（threshold=1，metric=`total_sessions`）尚未解锁
- **WHEN** GET `/api/analytics/achievements`
- **THEN** 响应中 `first_steps` 的 `unlocked` SHALL 为 `true`
- **AND** `unlocked_at` SHALL 为本次调用的时间戳
- **AND** `user_achievements` 表 SHALL 新增 `(user_id, 'first_steps')` 行

#### Scenario: 进度未达阈值
- **GIVEN** 成就 `streak_7` 要求 `streak_days >= 7`，user 当前 `streak_days=3`
- **WHEN** GET `/api/analytics/achievements`
- **THEN** `streak_7.unlocked` SHALL 为 `false`
- **AND** `progress.current=3`、`progress.target=7`

#### Scenario: 已解锁成就不重复写入
- **GIVEN** `user_achievements` 已存在 `(user_id=42, 'first_steps')`
- **WHEN** user 42 再次调用 GET `/api/analytics/achievements`
- **THEN** `user_achievements` 表行数 SHALL 不变
- **AND** 响应中 `first_steps.unlocked_at` SHALL 等于历史首次解锁时间

#### Scenario: 成就 seed 缺失
- **GIVEN** `achievements` 表为空（部署遗漏 seed）
- **WHEN** GET `/api/analytics/achievements`
- **THEN** 响应 SHALL 为 `200 OK`
- **AND** `items` SHALL 为空数组（不抛 500）

---

### Requirement: 跨用户数据隔离
所有 `/api/analytics/*` 端点的 SQL 查询 SHALL 强制按 `user_id = current_user.id` 过滤，不 SHALL 提供任何"读取他人数据"的查询参数或路径。

#### Scenario: 端点不接受 user_id 参数
- **WHEN** GET `/api/analytics/stats?user_id=99` 由 user 42 携带 token 调用
- **THEN** 响应 SHALL 忽略 `user_id` 查询参数
- **AND** 聚合结果 SHALL 仅来自 user_id=42 的行

#### Scenario: 直接读取他人记录
- **GIVEN** user A 与 user B 各自有 `study_sessions` 行
- **WHEN** 任何已认证用户调用 `/api/analytics/*` 任一端点
- **THEN** 响应 SHALL NOT 包含调用方 user_id 之外用户的任何聚合数据
