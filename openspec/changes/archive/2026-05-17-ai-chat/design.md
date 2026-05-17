## Context

StudyPal 已具备 FastAPI 后端（JWT 鉴权、users + refresh_tokens 表、SQLAlchemy 2 + Alembic）与 React 前端（react-router-dom v7、AuthContext、API 客户端含 401 自动 refresh）。

本变更引入第一个外部 AI 集成。复用基线：
- 后端：`get_current_user` 依赖、`get_db` 生成器、Alembic、apiFetch 客户端
- 前端：ProtectedRoute、useAuth、apiFetch、DashboardLayout（不复用，但 ChatLayout 借鉴 grid 思路）

约束：
- API key 仅后端环境变量
- 用户隔离严格（404 而非 403，避免暴露资源存在）
- 流式响应不阻塞 worker
- 首屏 < 2 秒（chat 页延后加载 Markdown 渲染器是个选项，本变更暂不做 code splitting）

## Goals / Non-Goals

**Goals**：
- 后端：DeepSeek HTTP 集成 + SSE 流式转发 + DB 持久化 + 用户隔离
- 前端：标准 ChatUI（对话列表 + 消息流 + 输入）+ 流式增量渲染 + Markdown
- 个性化最小化但有效：注入 user 基本字段 + 可选 context_hint

**Non-Goals**：
- 不引入 LangChain / LlamaIndex 之类的 LLM 编排框架
- 不做 function calling / tool use
- 不做 RAG 向量检索
- 不做对话续写（"再生成"按钮）
- 不做模型抽象层（仅 DeepSeek，写死）

## Decisions

### 决策 1：流式协议——SSE 格式，fetch + ReadableStream 消费

| 选项 | 浏览器消费 | 支持 POST | 备注 |
|------|----------|---------|------|
| EventSource（标准 SSE） | EventSource API | ❌（只 GET） | POST 不行，直接淘汰 |
| **SSE 格式 + fetch + ReadableStream** | fetch().body.getReader() | ✅ | 选这个 |
| WebSocket | WebSocket API | ✅ | 过重，对单方向流式不必要 |
| 普通 chunked HTTP 自定义协议 | fetch ReadableStream | ✅ | 没标准格式，自造帧麻烦 |

**选 SSE 格式 over fetch**。响应帧格式：

```
data: {"delta": "你好"}\n\n
data: {"delta": "，今天"}\n\n
data: {"delta": "学了"}\n\n
data: {"done": true, "message_id": 42}\n\n
```

错误帧：
```
data: {"error": "AI 服务暂时不可用"}\n\n
```

后端用 `StreamingResponse(generator, media_type="text/event-stream")`，前端用 `fetch().body.pipeThrough(TextDecoderStream).getReader()` + 按 `\n\n` 切分。

### 决策 2：DeepSeek 调用方式——httpx AsyncClient，async generator 透传

DeepSeek API 兼容 OpenAI 协议（`/chat/completions` + `stream: true`）。**不引入 openai SDK**——直接用 httpx 调用 HTTPS 端点。

调用流程：
```
POST /api/chat/conversations/{id}/messages
    │
    ▼
    持久化 user message 到 DB
    │
    ▼
    构造 system + 历史 messages
    │
    ▼
    httpx.AsyncClient.stream("POST", "https://api.deepseek.com/v1/chat/completions", json={..., "stream": true})
    │
    ▼
    async for chunk → 解析 SSE → 提取 delta.content → yield SSE 帧给前端
    │
    ▼
    累积完整内容 → 持久化 assistant message 到 DB
    │
    ▼
    yield 最终 done 帧
```

后端用 **async** 路由（FastAPI 原生支持），允许长时间持有连接而不占满同步 worker。SQLAlchemy 操作用 sync 仍然 OK（fast enough，无大量并发 chat 时不阻塞）。

### 决策 3：数据库 schema

```
conversations
─────────────────────────────────────────
id            INTEGER PRIMARY KEY
user_id       INTEGER NOT NULL FK→users.id ON DELETE CASCADE
title         TEXT NOT NULL DEFAULT "新对话"
created_at    DATETIME NOT NULL
updated_at    DATETIME NOT NULL

INDEX ix_conversations_user_id (user_id)


messages
─────────────────────────────────────────
id              INTEGER PRIMARY KEY
conversation_id INTEGER NOT NULL FK→conversations.id ON DELETE CASCADE
role            TEXT NOT NULL CHECK (role IN ('user', 'assistant'))
content         TEXT NOT NULL
created_at      DATETIME NOT NULL

INDEX ix_messages_conv (conversation_id, created_at)
```

**不存 role=system**——system prompt 每次按当前 user state 重新构造，避免历史 prompt 过期。

### 决策 4：System Prompt 构造（`prompt_builder.py`）

```
你是 StudyPal 的学习助手，正在帮 {email_local} 学习。
当前学习状态：连续打卡 {streak_days} 天，等级 Lv.{level}。
{context_hint_section}

请用简洁、具体、可执行的建议回复用户。
如果用户问代码相关问题，用 Markdown 代码块给出。
不要重复用户的问题。
```

`{context_hint_section}` 为空时整段不出现；非空时插入 "用户当前看到的数据：{hint}"。

### 决策 5：目录结构

```
backend/app/
├── models/
│   ├── conversation.py            ◀── 新增
│   └── message.py                 ◀── 新增
├── schemas/
│   └── chat.py                    ◀── 新增（ConversationOut / MessageIn / SendMessageIn）
├── services/
│   ├── chat_service.py            ◀── 新增（DB CRUD）
│   ├── deepseek_client.py         ◀── 新增（httpx stream）
│   └── prompt_builder.py          ◀── 新增
├── api/
│   └── chat.py                    ◀── 新增（4 端点）
└── alembic/versions/
    └── 0002_chat.py               ◀── 新增

src/
├── pages/
│   └── ChatPage.tsx               ◀── 新增
├── components/chat/               ◀── 新增子目录
│   ├── ChatLayout.tsx             # sidebar + main 两栏
│   ├── ConversationList.tsx       # 左侧对话列表
│   ├── ConversationItem.tsx
│   ├── MessageList.tsx            # 消息流容器（含自动滚动）
│   ├── MessageBubble.tsx          # 单条气泡
│   ├── MarkdownContent.tsx        # react-markdown 包装
│   └── ChatInput.tsx              # textarea + 发送按钮
├── hooks/
│   └── useAutoScroll.ts           ◀── 新增
└── api/
    └── chat.ts                    ◀── 新增（含 streamMessage 异步生成器）
```

组件依赖：

```
                /chat
                  │
                  ▼
            ChatPage
                  │
            ┌─────┴─────┐
            ▼           ▼
     ConversationList  MessageList
            │           │
            ▼           ▼
     ConversationItem  MessageBubble
                        │
                        └── MarkdownContent (assistant only)
            
       ChatInput  ── 调 api/chat.streamMessage
```

### 决策 6：前端流式消费 API

`src/api/chat.ts` 暴露：

```ts
async function* streamMessage(
  conversationId: number,
  content: string,
  contextHint?: string,
): AsyncGenerator<StreamEvent>

type StreamEvent =
  | { kind: 'delta'; text: string }
  | { kind: 'done'; messageId: number }
  | { kind: 'error'; detail: string }
```

调用者：

```ts
for await (const evt of streamMessage(id, "你好")) {
  if (evt.kind === 'delta') setAssistantText((s) => s + evt.text)
  else if (evt.kind === 'error') showError(evt.detail)
  else if (evt.kind === 'done') markComplete(evt.messageId)
}
```

**注意**：`streamMessage` 内部需注入 `Authorization: Bearer <access>` 头。**不**走标准 `apiFetch`（apiFetch 假设 JSON 响应），而是直接用 fetch + 手动 401 处理：401 → 调 refresh → 重试一次（与 apiFetch 同语义但 inline 实现）。

### 决策 7：Markdown 渲染选型——react-markdown + remark-gfm

| 选项 | 体积 (gzip) | 备注 |
|------|------------|-----|
| **react-markdown + remark-gfm** | ~30 KB | 选这个；GFM 支持表格、任务列表、删除线 |
| marked + DOMPurify | ~25 KB | 需自己写 XSS 防护 + 解析 |
| 自写正则 | ~0 KB | 不够稳健 |

react-markdown 本身做 XSS 防护（不渲染 raw HTML），无需额外清理。

代码块用 react-markdown 默认 `<code>` + Tailwind 样式，**不** 引入 syntax highlighter（避免再 +100KB；后续按需）。

### 决策 8：用户隔离实现——404 而非 403

任何 chat 端点拿 `conversation_id` 时：
```python
conv = db.scalar(
    select(Conversation).where(
        Conversation.id == conversation_id,
        Conversation.user_id == current_user.id,
    )
)
if conv is None:
    raise HTTPException(404)
```

返回 404 而非 403，避免通过状态码差异探测"资源是否存在"。

### 决策 9：错误信息脱敏

DeepSeek 任何错误（4xx / 5xx / 超时 / 网络）一律映射为：
- 流式中：`{"error": "AI 服务暂时不可用"}`
- 启动期 key 缺失：HTTP 503 + `{"detail": "AI 服务暂时不可用"}`

后端 `logging.warning(...)` 内部记录真实错误供运维，但响应体严格统一文案。

### 决策 10：标题策略

- 新对话默认 title = `"新对话"`
- 发送首条消息成功后，service 层 SHALL 自动把 title 更新为该消息内容前 30 字符（截断）
- 本变更不提供"重命名标题"端点（OOS）

## Risks / Trade-offs

- **[风险] DeepSeek 网络超时阻塞流式连接** → 用 httpx `timeout=httpx.Timeout(60.0, read=120.0)`；前端用户能 close 浏览器停止；后端不实现 abort
- **[风险] 流中途客户端断开导致 assistant 半段入库** → 接受。生成器 finally 块判断累积内容长度，> 0 才入库；半段也是合法历史
- **[风险] async 路由 + sync SQLAlchemy 在 DB 操作期阻塞 event loop** → 接受。chat 场景写入轻、读取轻，DB 操作不会成为瓶颈
- **[风险] localStorage 中 access token 过期，流式请求中断** → 流式接口启动前先用一次 GET /me 隐式校验？过度设计；接受偶尔 token 过期导致 401 → 前端走 refresh + 提示重试
- **[权衡] 不引 openai SDK** → 多写 ~50 行 httpx 代码；省 ~150KB 后端依赖；DeepSeek 协议固定，迁移成本可控
- **[权衡] system prompt 写死** → 灵活性低但可测试性高；后续 prompt 工程变更可单独迭代
- **[权衡] 不做 code splitting** → ChatPage + react-markdown 全部进首屏 bundle；可接受（增量 ~40KB gzip），后续若首屏体积超标再拆

## Migration Plan

**后端**：
1. 在 `backend/.env` 加 `DEEPSEEK_API_KEY=<your-key>`（用新生成的，不复用已泄露的）
2. `alembic upgrade head` 创建 conversations + messages 表
3. 重启 uvicorn

**前端**：
1. `npm install react-markdown remark-gfm`
2. `npm run dev`
3. 登录后访问 `/chat`

**回滚**：详见 proposal。

## Open Questions

- **是否在 `/chat` 入口处自动创建一个默认 conversation**：若用户从不点"新对话"按钮，会停留在空白主区。倾向不自动创建（避免无意义空对话堆积），但首次进入页面 SHALL 提示"点击「新对话」开始"
- **流式中 ESC / 按钮取消**：当前 OOS，但 UX 友好度差。记录为后续变更 `ai-chat-cancel`
- **historic messages 注入到 DeepSeek 的最大长度**：长对话会超 token 限制。本变更简单做：取最近 20 条 message 注入；未来改 RAG / 摘要
