## Why

StudyPal 当前只有前端 mock 数据，无法跨设备/会话保留学习状态，也无身份概念以承载未来 AI 个性化、社交、积分等能力。本变更引入项目首个后端服务（FastAPI），落地用户注册/登录/JWT 鉴权与基础 Profile，建立后续所有"用户态"功能的根基。

## What Changes

- **BREAKING（仓库层面）**：项目从纯前端单包仓库扩展为前后端 monorepo——新增 `backend/` 子目录承载 FastAPI 服务
- 新增 FastAPI 应用骨架（`backend/app/`），含路由、依赖注入、配置、异常处理基础设施
- 新增数据库基础设施：SQLite 3 + SQLAlchemy ORM + Alembic 迁移
- 新增鉴权能力：
  - 注册：邮箱 + 密码（bcrypt/argon2 哈希），返回 access + refresh token
  - 登录：邮箱 + 密码 → 返回 access + refresh token
  - JWT access token（短期，建议 15 分钟）+ refresh token（长期，建议 7 天）
  - refresh 端点：用 refresh token 换发新 access token
  - 受保护资源用 `Authorization: Bearer <access>` 头校验
- 新增用户 Profile：avatar URL、streak_days（连续学习天数）、level（等级，本变更仅暴露字段与读接口，等级计算规则放在后续变更）
- 新增 `GET /me` 端点：返回当前用户的 Profile
- 新增 `PATCH /me` 端点：更新 avatar
- 数据库表：`users`、`refresh_tokens`（或等价的 token 黑名单/会话表）
- Alembic 初始化迁移 + 首次迁移脚本
- 新增后端启动脚本与开发依赖（pyproject.toml / requirements.txt）

## Capabilities

### New Capabilities
- `user-auth`: 注册、登录、JWT 签发与刷新、密码哈希、Bearer 鉴权中间件、token 撤销/失效语义
- `user-profile`: 用户基础资料（email、avatar、streak_days、level）的数据模型、读写端点、字段约束

### Modified Capabilities
（无——`study-dashboard` 是前端能力，不受本变更影响；前端接入用户态在独立变更中处理）

## Impact

- **新增代码**
  - `backend/`（全新目录）：FastAPI 应用、模型、schemas、路由、依赖、配置、迁移
  - `backend/alembic/`：Alembic 配置与版本目录
  - `backend/tests/`：pytest 测试目录（覆盖 happy path 与关键错误场景）
- **新增依赖（Python）**：fastapi、uvicorn、sqlalchemy、alembic、pydantic[email]、passlib[bcrypt] 或 argon2-cffi、python-jose 或 pyjwt、python-multipart、httpx + pytest（dev）
- **新增配置**：`.env` 模板（`JWT_SECRET`、`JWT_ALG`、`ACCESS_TOKEN_TTL`、`REFRESH_TOKEN_TTL`、`DATABASE_URL`）
- **不影响前端**：`src/` 完全不动；前端继续可独立 `vite build` 与 `gh-pages deploy`
- **CI/构建**：无现成 CI 配置，本变更暂不引入；如需要将另起变更
- **部署形态**（重大决策点，需用户确认，见下方 Open Questions）

## Out-of-Scope（明确不做）

- ❌ **后台管理**（admin panel / 管理员账号 / 用户管理后台），按用户明确指示
- ❌ 前端登录/注册 UI 与路由（前端集成在 `auth-frontend` 之类的独立变更中处理）
- ❌ OAuth 第三方登录（GitHub / Google）—— 仅本地邮箱+密码
- ❌ 邮箱验证码 / 找回密码 / 修改密码流程
- ❌ MFA / 二次验证 / 设备绑定
- ❌ 速率限制 / IP 风控 / 暴力破解防护（建议独立的 `auth-hardening` 变更）
- ❌ 用户等级的**计算规则**（本变更仅暴露 level 字段；规则由 `gamification` 变更定义）
- ❌ 学习活动写入逻辑（streak_days 字段存在但本变更不实现自动更新；由 `study-tracking` 变更负责）
- ❌ 用户头像上传/存储（本变更仅存储 URL；CDN/对象存储集成另起变更）
- ❌ Production 部署配置（Docker、systemd、反向代理等）
- ❌ 邮件发送服务集成
- ❌ 国际化 / 多语言响应

## Open Questions（需用户裁决，影响后续 artifact）

1. **后端代码位置**：本提案默认放在 `backend/` 子目录与前端同仓（monorepo）。若希望独立仓库，需调整。
2. **部署平台**：`openspec/config.yaml` 当前声明"前后端统一 GitHub Pages"——GitHub Pages 无法承载 FastAPI。本变更需要选定后端部署平台（Render / Railway / Fly.io / 自建 VPS / Vercel Functions / Cloudflare Workers + Python via Pyodide 等），否则交付物无法上线。本变更范围**不实现**部署，但需确定方向以避免后续返工。
3. **前端登录 UI**：本提案默认 OUT，由独立变更负责。如希望本变更覆盖前端，需扩张范围与新增前端 spec。
4. **JWT 撤销策略**：选项 A——纯无状态短 TTL access + 长 TTL refresh，refresh 存 DB 可主动撤销；选项 B——access 也存 DB 黑名单。倾向 A（性能 + 简洁）。具体在 design.md 决策。
5. **密码哈希算法**：bcrypt（passlib 默认，成熟）vs argon2（更现代，OWASP 推荐）。倾向 argon2，但需确认无平台兼容问题。

## 回滚方案

本变更引入全新的后端模块，rollback 路径清晰：

1. **Git 层**：在独立分支（如 `feat/user-auth`）开发，若决定放弃，整分支不合入即可；若已合入，`git revert <merge-commit>` 删除 `backend/` 目录与新依赖。
2. **数据库层**：SQLite 数据库文件位于 `backend/`（如 `studypal.db`），删除文件即清空所有 auth 数据，无外部依赖。
3. **前端**：本变更不动 `src/`，前端构建与部署完全不受影响——回滚后前端仍正常运行（仍为 mock 数据）。
4. **依赖**：所有新增依赖在 `backend/pyproject.toml` 或 `backend/requirements.txt` 中，与前端的 `package.json` 隔离，互不污染。
5. **配置**：`.env` 仅本地/部署环境读取，回滚时删除环境变量或不部署即生效。
