## Why

StudyPal 三大基础能力（Dashboard / Auth / 后端身份）已就位，但学习者获得的只是被动数据展示——没有交互式建议。引入 AI 对话能力让用户能用自然语言提问、获得基于自身学习状态（streak_days、level、当前视图摘要）的个性化建议，把"看数据"升级为"和数据对话"。

## What Changes

- 新增 `/chat` 路由（受 ProtectedRoute 保护）：左侧对话列表 + 右侧消息流 + 输入框的标准 ChatUI
- 新增后端 4 个 REST 端点：
  - `POST /api/chat/conversations` —— 新建对话
  - `GET /api/chat/conversations` —— 列出当前用户的对话
  - `GET /api/chat/conversations/{id}` —— 拉取单对话的全部消息
  - `POST /api/chat/conversations/{id}/messages` —— **流式**发送用户消息并接收 AI 回复（SSE 格式 chunks）
- 新增数据表：
  - `conversations`：id / user_id / title / created_at / updated_at
  - `messages`：id / conversation_id / role(`user`/`assistant`) / content / created_at
- 新增 DeepSeek API 客户端（后端，HTTP 调用）：使用环境变量 `DEEPSEEK_API_KEY` 配置；不暴露给前端
- 新增 system prompt 构造逻辑：注入 user.email / streak_days / level，以及前端发来的 `context_hint`（可选，当前 dashboard 摘要）
- 修改 `Sidebar.tsx`：菜单中的"AI 助手"项变为真链接，跳转 `/chat`
- 前端 ChatUI：消息气泡（user/assistant 区分色）+ Markdown 渲染（含代码块）+ 流式增量追加 + 用户在底部时自动滚动 + Enter 发送 / Shift+Enter 换行
- 新增前端依赖：`react-markdown`、`remark-gfm`（gfm 支持 task list / 表格）

## Capabilities

### New Capabilities
- `ai-chat`: 对话/消息的存储与读写、DeepSeek 调用与流式响应、用户隔离、前端 ChatUI 与流式消费、个性化 system prompt 构造

### Modified Capabilities
（无 spec 级别行为变更——sidebar 的"AI 助手"按钮原本就是 4 项 nav 之一，本变更让它有了真实跳转目标，但 study-dashboard spec 已声明"菜单项 MAY 为静态条目"，扩展为可跳转不违反该 spec）

## Impact

- **后端新增**
  - `backend/app/models/conversation.py`、`backend/app/models/message.py`
  - `backend/app/schemas/chat.py`
  - `backend/app/services/chat_service.py`（DB CRUD）
  - `backend/app/services/deepseek_client.py`（DeepSeek HTTP 客户端，含流式解析）
  - `backend/app/services/prompt_builder.py`（system prompt 构造）
  - `backend/app/api/chat.py`（4 端点）
  - `backend/alembic/versions/0002_chat.py` 迁移
  - `backend/tests/test_chat.py`
- **后端新增依赖**：`httpx`（已存在 dev 组，需提到 runtime 组）；DeepSeek 自身只是 HTTP，无 SDK 依赖
- **后端新增环境变量**：`DEEPSEEK_API_KEY`、`DEEPSEEK_API_BASE`（默认 `https://api.deepseek.com`）、`DEEPSEEK_MODEL`（默认 `deepseek-chat`）
- **前端新增**
  - `src/pages/ChatPage.tsx`
  - `src/components/chat/`：`ChatLayout` / `ConversationList` / `MessageList` / `MessageBubble` / `ChatInput` / `MarkdownContent`
  - `src/api/chat.ts`（含流式消费 helper）
  - `src/hooks/useAutoScroll.ts`
- **前端新增依赖**：`react-markdown`、`remark-gfm`
- **修改文件**：
  - `src/App.tsx`：增加 `/chat` 路由
  - `src/components/dashboard/Sidebar.tsx`：菜单项可跳转（仍保留 4 项）
  - `src/data/study/navigation.ts`：在 `NavItem` 类型加 `path` 字段
- **CORS**：不变（前后端 origin 不变）
- **安全**：API key 仅后端读取 .env；前端无任何 deepseek 关键字
- **构建**：前端 bundle 预计增加 ~40 KB gzip（react-markdown + remark-gfm + 内部使用）

## Out-of-Scope（明确不做）

- ❌ 语音输入
- ❌ 文件 / 图片上传
- ❌ 模型切换 UI（仅 DeepSeek 一家，不内置 OpenAI / Anthropic / Gemini 多模型抽象）
- ❌ 对话搜索 / 标签 / 收藏 / 分类管理
- ❌ 对话标题自动生成（用第一条消息截断作为标题）
- ❌ 重新生成 / 编辑历史消息
- ❌ prompt 工程界面（system prompt 写死在后端，不暴露给用户）
- ❌ token 用量计费 / 速率限制（独立 `ai-quota` 变更负责）
- ❌ 多设备实时同步（用户在 A 设备发消息，B 设备需手动刷新才看到）
- ❌ Streaming 中途取消 / 暂停（点了发送就跑完）
- ❌ AI 调用真实学习记录的"工具调用"（function calling）—— 个性化仅注入用户基本字段与可选 context_hint

## 回滚方案

1. **Git**：在 `test-dev` 分支开发；不合入即回滚；合入后 `git revert` 删除新增文件与依赖
2. **数据库**：`alembic downgrade -1` 撤销本变更的迁移（删除 conversations + messages 两张表）；用户表不受影响
3. **API key**：删除 `backend/.env` 中的 `DEEPSEEK_API_KEY` 行即可；本变更不调用外部任何第三方账号绑定
4. **前端依赖**：`npm uninstall react-markdown remark-gfm` 清理
5. **路由**：删除 `/chat` 路由后用户访问会 catch-all 跳 `/`，无残留状态

## 安全约束（高优先级，须落实到 design 与 tasks）

- ❗ `DEEPSEEK_API_KEY` 仅在 `backend/.env`（git-ignored），代码中只读 `settings.deepseek_api_key`，**禁止** 出现明文 key
- ❗ 任何用户 SHALL 只能读写自己的 conversation；后端所有 chat 端点都 SHALL 加 user_id 过滤
- ❗ 系统响应 SHALL NOT 在错误信息中泄露 DeepSeek 返回的原始 error（仅暴露通用"AI 服务暂时不可用"）
