## 1. 后端依赖与环境

- [x] 1.1 复用检查：httpx 之前在 dev 组，需提升到主 dependencies
- [x] 1.2 `backend/pyproject.toml`：httpx 移到主 dependencies；新增 pytest-asyncio dev 依赖
- [x] 1.3 `pip install -e ".[dev]"` 重新安装
- [x] 1.4 `backend/.env.example`：追加 `DEEPSEEK_API_KEY` / `DEEPSEEK_API_BASE` / `DEEPSEEK_MODEL`
- [x] 1.5 `backend/.env`：占位字段已加（用户本地填入新生成的 key 即可；旧 key 必须吊销）
- [x] 1.6 `backend/app/config.py`：新增 deepseek_api_key（Optional）、deepseek_api_base、deepseek_model
- [x] 1.7 **验证**：`python -c "from app.config import settings; ..."` 输出正确（key 未设；预期）

## 2. 数据模型与迁移

- [x] 2.1 `backend/app/models/conversation.py`：Conversation ORM，user_id FK CASCADE，updated_at onupdate
- [x] 2.2 `backend/app/models/message.py`：Message ORM，CHECK role IN ('user','assistant')，复合索引 ix_messages_conv_created
- [x] 2.3 `backend/app/models/__init__.py` 导出 Conversation + Message
- [x] 2.4 手写 `alembic/versions/0002_chat.py`（避免 autogenerate 漂移）：完整 upgrade/downgrade
- [x] 2.5 **验证**：`alembic upgrade head` 成功；4 张表（users / refresh_tokens / conversations / messages）齐全

## 3. DeepSeek 客户端与 Prompt Builder

- [x] 3.1 `backend/app/services/prompt_builder.py`：`build_system_message(user, context_hint)` 按 design 模板生成；email 取本地部分
- [x] 3.2 `backend/app/services/deepseek_client.py`：
  - `DeepSeekClient(api_key, base, model)` 构造校验 api_key
  - `async stream_chat(messages) -> AsyncIterator[str]`：httpx.AsyncClient stream POST `/v1/chat/completions`，解析 SSE `data:` 行，提取 `choices[0].delta.content`
  - 遇 `data: [DONE]` 退出；任何异常映射为 DeepSeekError
- [x] 3.3 **验证**：DeepSeekError 包装所有上游异常，原始详情仅写日志不外泄

## 4. Chat Service（DB CRUD）

- [x] 4.1 `backend/app/schemas/chat.py`：所有 In schemas 用 `extra="forbid"`；SendMessageIn 限 1–8000 字符；ConversationDetailOut 含 messages
- [x] 4.2 `backend/app/services/chat_service.py`：
  - create / list / get（cross-user → 404）/ append_message / list_messages（含 limit 取最近 N）
  - append user 消息首次时若 conv.title="新对话"，改写为前 30 字符
- [x] 4.3 **验证**：单测 16 项覆盖（test_chat.py）

## 5. Chat API 端点

- [x] 5.1 `backend/app/api/chat.py`：4 个端点（create / list / detail / send_message），send_message 用 async + StreamingResponse
- [x] 5.2 流式端点：验证 conv 归属 + content 非空 → 持久化 user msg → system + 最近 20 条历史 → 流式 yield deltas + 异常分支 yield error 帧 → 正常结束在 finally 持久化 assistant + yield done 帧
- [x] 5.3 注册 `chat.router` 到 `app/main.py`
- [x] 5.4 **验证**：openapi.json 显示 4 个 `/api/chat/*` 路径；实测错误路径全部正确（503/422/404/401）

## 6. 后端测试套件扩展

- [x] 6.1 `tests/test_chat.py`：16 个测试覆盖 spec 全部 24 scenarios 的可测部分：
  - 创建 / 列出 / 详情 + 跨用户隔离（GET 与 POST messages 均测）
  - 未认证 401（4 个端点全测）
  - SendMessage 流式：成功流 + assistant 持久化 + DB 中 system 不入库
  - 首条消息自动改 title
  - content 空 / 超长 → 422
  - DeepSeekError → error 帧 + 原始错误不泄露 + assistant 不入库
  - System prompt 含 email/streak/level，含 context_hint
  - 缺 API key → 503
  - 提供方静默 → error 帧（不持久化空 assistant）
- [x] 6.2 **验证**：`pytest -v` 44/44 全过（28 prior + 16 new）

## 7. 前端依赖与 API 客户端

- [x] 7.1 `npm install react-markdown@^9 remark-gfm@^4`
- [x] 7.2 `src/api/chat.ts`：
  - 非流式：createConversation / listConversations / getConversation 走 apiFetch
  - 流式：streamMessage 内部 fetch + 401 → 调 `/api/auth/refresh` → 重试 → 失败 emit logout
  - 用 ReadableStream + TextDecoderStream 按 `\n\n` 切 SSE 帧；导出 StreamEvent 联合类型
- [x] 7.3 类型 Conversation / Message / ConversationDetail / StreamEvent
- [x] 7.4 **验证**：tsc 通过

## 8. ChatUI 组件

- [x] 8.1 `src/hooks/useAutoScroll.ts`：containerRef + stickToBottom（>80px 触底判定）+ scrollToBottom
- [x] 8.2 `src/components/chat/MarkdownContent.tsx`：react-markdown + remark-gfm，自定义 p/a/ul/ol/li/pre/code/h1-3/blockquote/table 组件应用 Tailwind + 暗色变体
- [x] 8.3 `MessageBubble.tsx`：user 紫色右对齐、assistant 浅色左对齐 + MarkdownContent；streaming 时含 animate-pulse 光标
- [x] 8.4 `MessageList.tsx`：消费 useAutoScroll；空时显占位「开始对话吧」
- [x] 8.5 `ChatInput.tsx`：textarea + Enter 发送 + Shift+Enter 换行 + submitting 全部 disabled + autoresize
- [x] 8.6 `ConversationItem.tsx`：单条对话条目（title + active 高亮）
- [x] 8.7 `ConversationList.tsx`：列表 + 顶部「+ 新对话」按钮 + loading/空态
- [x] 8.8 `ChatLayout.tsx`：顶部条（返回 Dashboard + 邮箱 + 登出）+ 左 sidebar + 右主区
- [x] 8.9 **验证**：tsc + lint 通过

## 9. ChatPage 与路由接线

- [x] 9.1 `src/pages/ChatPage.tsx`：
  - bootstrap useEffect 用 cancelled flag（满足 react-hooks/set-state-in-effect 规则）
  - 选中 conversation 时 loadConversation 拉历史
  - 发送时 optimistic user message + 流式 setStreamingText 累积；done 时 flush 到 messages；error 时回滚 user message
- [x] 9.2 `src/App.tsx`：增加 `/chat` 路由（受 ProtectedRoute 保护）
- [x] 9.3 `src/data/study/navigation.ts`：NavItem 增 `path?: string`；新增「AI 助手」菜单项指向 `/chat`；其余菜单项保持装饰性
- [x] 9.4 `src/components/dashboard/SidebarNavItem.tsx`：item.path 存在时用 `<Link>`，否则 button；用 `useLocation()` 自动判活跃
- [x] 9.5 **验证**：tsc + lint 通过；4 个菜单项 + 1 个有 path 跳转 `/chat`

## 10. 端到端验证

- [x] 10.1 `npm run lint` 通过
- [x] 10.2 `npm run build` 通过：JS 429.71 KB (gzip 131.69 KB) — 比 auth-frontend 后状态 +49.6 KB gzip，主要为 react-markdown + remark-gfm
- [x] 10.3 后端重启加载 chat 模块；openapi.json 显示 4 个 `/api/chat/*` 端点
- [x] 10.4 跨用户隔离：单测覆盖 + 实测 conversation 9999（不存在）返 404
- [x] 10.5 安全验证：`grep -i DEEPSEEK_API_KEY dist/assets/*.js` → 0 匹配；`grep "sk-"` → 仅 3 处 `sk-list`（remark-gfm 的 task-list 类名片段，非 key）
- [x] 10.6 **验证**：Out-of-Scope 自检——无语音/文件上传/模型切换 UI/对话搜索/重新生成/prompt 工程 UI/速率限制；DEEPSEEK_API_KEY 仅后端读取
