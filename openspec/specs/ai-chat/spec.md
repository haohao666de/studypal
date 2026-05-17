# ai-chat Specification

## Purpose
TBD - created by archiving change ai-chat. Update Purpose after archive.
## Requirements
### Requirement: 对话与消息持久化
系统 SHALL 在数据库中维护 `conversations` 与 `messages` 两张表。每个 conversation SHALL 归属一个用户（`user_id` 外键），每条 message SHALL 归属一个 conversation 并携带 `role` 为 `user` 或 `assistant`。

#### Scenario: 新建对话
- **GIVEN** 已认证用户 U
- **WHEN** U 调用 `POST /api/chat/conversations` 且请求体含 `{"title": "新对话"}`
- **THEN** 响应 SHALL 为 `201 Created`
- **AND** 数据库 `conversations` 表 SHALL 新增一行，`user_id = U.id`
- **AND** 响应体 SHALL 含 `id` / `title` / `created_at`

#### Scenario: 列出我的对话
- **GIVEN** 用户 U 有 3 个对话、用户 V 有 2 个对话
- **WHEN** U 调用 `GET /api/chat/conversations`
- **THEN** 响应 SHALL 仅返回 U 的 3 个对话，按 `updated_at desc` 排序
- **AND** 响应体 SHALL NOT 包含 V 的任何对话

#### Scenario: 读取对话详情
- **GIVEN** 用户 U 的对话 C 含 5 条消息
- **WHEN** U 调用 `GET /api/chat/conversations/{C.id}`
- **THEN** 响应 SHALL 为 `200 OK`
- **AND** 响应体 SHALL 含 `messages` 数组，按 `created_at asc` 排列

---

### Requirement: 对话访问控制
任何 chat 端点 SHALL 校验请求者持有 `Authorization: Bearer <access>` 头，并 SHALL 拒绝跨用户访问。

#### Scenario: 未认证
- **WHEN** 客户端不带 Authorization 头调用任意 `/api/chat/*` 端点
- **THEN** 响应 SHALL 为 `401 Unauthorized`

#### Scenario: 访问他人对话
- **GIVEN** 对话 C 归属用户 V
- **WHEN** 用户 U（U.id ≠ V.id）调用 `GET /api/chat/conversations/{C.id}`
- **THEN** 响应 SHALL 为 `404 Not Found`
- **AND** 响应 SHALL NOT 暴露该对话存在的事实

#### Scenario: 给他人对话发消息
- **GIVEN** 对话 C 归属用户 V
- **WHEN** U 调用 `POST /api/chat/conversations/{C.id}/messages`
- **THEN** 响应 SHALL 为 `404 Not Found`

---

### Requirement: 流式消息端点
系统 SHALL 提供 `POST /api/chat/conversations/{id}/messages`，接收用户消息并以 SSE 格式（`text/event-stream`）流式返回 AI 回复。

#### Scenario: 成功流式响应
- **GIVEN** 用户 U 的对话 C，请求体 `{"content": "你好"}` 与可选 `context_hint`
- **WHEN** U 调用上述端点
- **THEN** 响应 `Content-Type` SHALL 为 `text/event-stream`
- **AND** 响应体 SHALL 由若干 `data: {"delta": "..."}` 形式的 SSE 帧组成
- **AND** 最后一帧 SHALL 为 `data: {"done": true, "message_id": <int>}`
- **AND** 用户消息与完整 assistant 消息 SHALL 在结束时已持久化到 DB

#### Scenario: AI 服务失败
- **GIVEN** DeepSeek API 返回 5xx 或网络错误
- **WHEN** 用户发送消息
- **THEN** 响应流 SHALL 发送一帧 `data: {"error": "AI 服务暂时不可用"}`（统一文案）
- **AND** 用户消息 SHALL 已持久化（便于重试）
- **AND** assistant 消息 SHALL NOT 入库（不留下空记录）
- **AND** 响应体 SHALL NOT 包含 DeepSeek 原始错误信息

#### Scenario: 消息内容为空
- **WHEN** 请求体 `content` 为空字符串或仅含空白
- **THEN** 响应 SHALL 为 `422 Unprocessable Entity`
- **AND** SHALL NOT 调用 DeepSeek

#### Scenario: 消息内容过长
- **WHEN** 请求体 `content` 长度 > 8000 字符
- **THEN** 响应 SHALL 为 `422 Unprocessable Entity`

---

### Requirement: 个性化 System Prompt
系统 SHALL 在调用 DeepSeek 时构造包含当前用户基本信息的 system message：邮箱本地部分、`streak_days`、`level`，以及（若提供）`context_hint` 字符串。该 system message SHALL NOT 进入持久化的 messages 表。

#### Scenario: 包含用户字段
- **GIVEN** 用户 U.email=`alice@x.app`, streak_days=14, level=3
- **WHEN** U 发送任意消息
- **THEN** 发送给 DeepSeek 的请求 SHALL 含一条 role=system 的消息
- **AND** 该 system 消息 SHALL 包含字符串「alice」「14」「3」（或其等价表达）

#### Scenario: 携带 context_hint
- **WHEN** 请求体含 `{"content": "...", "context_hint": "本周完成 9/15 目标"}`
- **THEN** system message SHALL 包含 `本周完成 9/15 目标` 片段

#### Scenario: System message 不入库
- **WHEN** 任意消息发送完成
- **THEN** 数据库 `messages` 表 SHALL NOT 出现 role=`system` 的行

---

### Requirement: API Key 保护
DeepSeek API key SHALL 仅由后端从环境变量 `DEEPSEEK_API_KEY` 读取。任何客户端可见的资源 SHALL NOT 包含该 key。

#### Scenario: 前端 bundle 不含 key
- **WHEN** 构建后的 `dist/assets/*.js` 被任意字符串搜索
- **THEN** SHALL NOT 出现 `DEEPSEEK_API_KEY` 的值
- **AND** SHALL NOT 出现 `Authorization: Bearer sk-` 之类的直连 DeepSeek 请求头

#### Scenario: 缺失 key 时启动失败
- **WHEN** 后端启动时 `DEEPSEEK_API_KEY` 未配置且 chat 端点被调用
- **THEN** 响应 SHALL 为 `503 Service Unavailable` 且 detail 为通用文案

---

### Requirement: ChatUI 前端行为
`/chat` 路由 SHALL 渲染受保护的 Chat 页：左侧 ConversationList + 右侧 MessageList + 底部 ChatInput。消息 SHALL 用气泡区分 role；assistant 消息 SHALL 用 Markdown 渲染。

#### Scenario: 进入 /chat
- **GIVEN** 用户已登录
- **WHEN** 用户访问 `/chat`
- **THEN** SHALL 渲染对话列表（可能为空）+ 主区（提示「选择或新建对话」）
- **AND** SHALL NOT 自动选中任何对话

#### Scenario: 新建并发送首条消息
- **WHEN** 用户点击「新对话」并发送一条消息
- **THEN** 前端 SHALL 调用 POST conversations 拿到 id，再调用 messages 端点
- **AND** assistant 消息 SHALL 在流式 chunk 到达时增量渲染

#### Scenario: Markdown 渲染
- **GIVEN** assistant 消息内容含 \`\`\`代码块\`\`\` 与 `**粗体**`
- **WHEN** 消息渲染完毕
- **THEN** 代码块 SHALL 用等宽字体 + 浅灰背景展示
- **AND** 粗体 SHALL 以 `<strong>` 渲染

#### Scenario: 未认证访问
- **GIVEN** localStorage 无 access_token
- **WHEN** 用户访问 `/chat`
- **THEN** ProtectedRoute SHALL 重定向到 `/login`

---

### Requirement: 自动滚动与输入交互
当用户处于消息列表底部时，新消息追加 SHALL 自动保持视图贴底；当用户主动向上滚动后，新消息追加 SHALL NOT 强制把视图拉回底部。输入框 SHALL 支持 Enter 发送、Shift+Enter 换行。

#### Scenario: 用户在底部时新消息追加
- **GIVEN** 用户视图在消息列表底部
- **WHEN** assistant 流式 chunk 到达
- **THEN** 容器 SHALL 自动滚动以保持新内容可见

#### Scenario: 用户主动上滑后新消息追加
- **GIVEN** 用户已向上滚动离开底部
- **WHEN** assistant 流式 chunk 到达
- **THEN** 视图 SHALL 保持当前位置不动
- **AND** 可选地 SHALL 显示一个"新消息"提示按钮（本变更不强制实现）

#### Scenario: Enter 发送
- **WHEN** 用户在输入框按 Enter（无 Shift）且内容非空
- **THEN** SHALL 触发发送
- **AND** 输入框 SHALL 清空

#### Scenario: Shift+Enter 换行
- **WHEN** 用户在输入框按 Shift+Enter
- **THEN** SHALL 仅插入换行
- **AND** SHALL NOT 触发发送

#### Scenario: 发送中禁用
- **WHEN** 一条消息正在流式接收
- **THEN** 输入框与发送按钮 SHALL 处于 disabled 状态
- **AND** 流结束后 SHALL 恢复可用

