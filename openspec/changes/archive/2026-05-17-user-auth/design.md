## Context

StudyPal 当前是纯前端 SPA（详见 proposal）。本变更引入项目首个后端服务，落地以下功能：用户注册/登录、JWT 鉴权、token 刷新、用户 Profile（avatar/streak_days/level）。

**采纳的提案默认值**（与 proposal Open Questions 对齐）：
- 后端代码位置：`backend/`（与 `src/` 同仓 monorepo）
- 部署平台：**倾向 Fly.io**（持久卷支持 SQLite + Docker + 免费层够个人项目），本变更不实现部署
- 前端登录 UI：OUT，留给独立变更
- JWT 撤销策略：**无状态 access + DB 存 refresh**（可主动撤销）
- 密码哈希：**argon2**（OWASP 推荐）

## Goals / Non-Goals

**Goals**：
- 后端服务可独立运行（`uvicorn` 一行启动），与前端构建解耦
- 端点契约清晰且符合 REST 习惯，前端后续集成成本低
- 数据库迁移可版本化、可回滚（Alembic）
- 密码与 token 处理符合常见最佳实践（argon2、短 TTL access、可撤销 refresh）
- 项目首个后端，要为后续学习记录/AI/排行等能力打稳骨架（清晰分层：`api / services / models / schemas`）

**Non-Goals**：
- 不做生产部署配置（Docker / CI / 反向代理 / TLS）
- 不做后台管理
- 不做 OAuth / MFA / 邮箱验证 / 找回密码
- 不实现 streak_days 自动累加（仅暴露字段）
- 不实现 level 计算规则（仅暴露字段；规则属于 `gamification`）
- 不做头像上传到对象存储（仅存 URL 字符串）

## Decisions

### 决策 1：目录结构

```
backend/
├── pyproject.toml             # 依赖、ruff、pytest 配置
├── alembic.ini                # Alembic 配置（指向 alembic/）
├── alembic/
│   ├── env.py
│   ├── script.py.mako
│   └── versions/
│       └── 0001_init.py       # 创建 users + refresh_tokens
├── app/
│   ├── __init__.py
│   ├── main.py                # FastAPI 实例、路由挂载、CORS
│   ├── config.py              # Settings（pydantic-settings 读 .env）
│   ├── database.py            # engine、SessionLocal、Base、get_db
│   ├── security.py            # 密码哈希、JWT 编解码、依赖项 get_current_user
│   ├── models/
│   │   ├── __init__.py
│   │   ├── user.py            # User ORM
│   │   └── refresh_token.py   # RefreshToken ORM
│   ├── schemas/
│   │   ├── __init__.py
│   │   ├── auth.py            # RegisterIn / LoginIn / TokenPair / RefreshIn
│   │   └── user.py            # UserOut / ProfileUpdateIn
│   ├── services/
│   │   ├── __init__.py
│   │   ├── auth_service.py    # 注册、登录、refresh、签发与撤销
│   │   └── user_service.py    # 读 / 更新 profile
│   └── api/
│       ├── __init__.py
│       ├── auth.py            # /auth/* 路由
│       └── users.py           # /me 路由
└── tests/
    ├── conftest.py            # 测试 DB fixture（in-memory SQLite + 覆盖 get_db）
    ├── test_auth.py
    └── test_profile.py
```

模块依赖图：

```
                      main.py
                        │
              ┌─────────┴─────────┐
              ▼                   ▼
         api/auth.py          api/users.py
              │                   │
              │ depends           │ depends
              ▼                   ▼
        services/auth_service  services/user_service
              │                   │
              └────────┬──────────┘
                       ▼
              models/* (User, RefreshToken)
                       │
                       ▼
                 database.py (Session)
                       │
                       ▼
                  SQLite (.db file)

         security.py  ◀── 被 api/* 与 services/* 共用
         config.py    ◀── 被全局读取
         schemas/*    ◀── 被 api/* 引用（请求/响应模型）
```

**为什么分 `services/`**：路由层（`api/`）只做"请求/响应/状态码"，业务规则（注册去重、token 旋转等）放 service，便于单测与未来复用。

### 决策 2：技术栈与版本

| 类别 | 选择 | 备选 | 理由 |
|------|------|------|------|
| Web 框架 | **FastAPI** ≥ 0.110 | Flask, Starlette | 与 Pydantic 集成、自动 OpenAPI、依赖注入对鉴权友好 |
| ASGI 服务器 | **uvicorn** | hypercorn | 与 FastAPI 文档一致，开发体验最熟 |
| ORM | **SQLAlchemy 2.x**（async 或 sync 均可） | SQLModel, Tortoise | 生态成熟，Alembic 原生支持 |
| 迁移 | **Alembic** | 手写 SQL | SQLAlchemy 官方搭档 |
| 数据库（开发） | **SQLite 3** | Postgres | proposal 钦定；Fly.io 持久卷可承载 |
| Settings | **pydantic-settings** | python-decouple | 与 Pydantic 统一类型校验 |
| 密码哈希 | **argon2-cffi**（via passlib.context CryptContext） | bcrypt | OWASP 推荐，抗 GPU 强 |
| JWT | **python-jose[cryptography]** | pyjwt | 支持 HS/RS 多算法 |
| 测试 | **pytest** + **httpx**（TestClient via FastAPI） | unittest | 与 FastAPI 文档示例一致 |
| 同步 vs Async | **同步 SQLAlchemy**（first cut） | async | 简化第一版；性能瓶颈出现再迁 async |

### 决策 3：数据模型

```
users
─────────────────────────────────────────
id              INTEGER PRIMARY KEY AUTOINCREMENT
email           TEXT NOT NULL UNIQUE
password_hash   TEXT NOT NULL            -- argon2 hash
avatar_url      TEXT NULL                -- 仅存 URL
streak_days     INTEGER NOT NULL DEFAULT 0
level           INTEGER NOT NULL DEFAULT 1
created_at      DATETIME NOT NULL
updated_at      DATETIME NOT NULL

INDEX idx_users_email (email)


refresh_tokens
─────────────────────────────────────────
id              INTEGER PRIMARY KEY AUTOINCREMENT
user_id         INTEGER NOT NULL FK → users(id) ON DELETE CASCADE
token_hash      TEXT NOT NULL UNIQUE     -- 存哈希而非明文
expires_at      DATETIME NOT NULL
revoked_at      DATETIME NULL            -- 软撤销
created_at      DATETIME NOT NULL

INDEX idx_refresh_user (user_id)
INDEX idx_refresh_hash (token_hash)
```

**Refresh token 处理**：
- 签发时把 token **明文**返回客户端
- 服务端只存 SHA-256(token) 到 `token_hash`，避免库泄露即获取所有 refresh
- 撤销 = 把 `revoked_at` 写入当前时间
- 校验：查 token_hash 存在、未过期、未撤销 → 通过
- **Token 旋转**：每次 refresh 成功，撤销旧 refresh + 签发新 refresh（防止重放窃取）

### 决策 4：API 端点规范

所有端点前缀 `/api`。请求/响应均 JSON；错误用 `{"detail": "..."}` 统一格式（FastAPI 默认）。

#### `POST /api/auth/register`
| 项 | 内容 |
|---|---|
| 请求体 | `{ "email": string(email), "password": string(min=8) }` |
| 成功 | `201 Created` + `{ "access_token": str, "refresh_token": str, "token_type": "bearer", "expires_in": int }` |
| 错误 | `400` 邮箱格式/密码长度不合规 / `409` 邮箱已注册 |

#### `POST /api/auth/login`
| 项 | 内容 |
|---|---|
| 请求体 | `{ "email": string, "password": string }` |
| 成功 | `200 OK` + 同 register 的 TokenPair |
| 错误 | `401` 邮箱不存在或密码错误（统一错误信息避免账号枚举） |

#### `POST /api/auth/refresh`
| 项 | 内容 |
|---|---|
| 请求体 | `{ "refresh_token": string }` |
| 成功 | `200 OK` + 新的 TokenPair（旧 refresh 被撤销） |
| 错误 | `401` token 不存在 / 已过期 / 已撤销 |

#### `POST /api/auth/logout`
| 项 | 内容 |
|---|---|
| 请求头 | `Authorization: Bearer <access>` |
| 请求体 | `{ "refresh_token": string }`（可选，建议提供以撤销） |
| 成功 | `204 No Content` |
| 错误 | `401` access token 无效 |

#### `GET /api/me`
| 项 | 内容 |
|---|---|
| 请求头 | `Authorization: Bearer <access>` |
| 成功 | `200 OK` + `{ "id": int, "email": str, "avatar_url": str\|null, "streak_days": int, "level": int, "created_at": iso8601 }` |
| 错误 | `401` 未认证 |

#### `PATCH /api/me`
| 项 | 内容 |
|---|---|
| 请求头 | `Authorization: Bearer <access>` |
| 请求体 | `{ "avatar_url": string\|null }`（本变更仅允许更新 avatar） |
| 成功 | `200 OK` + 更新后的 UserOut |
| 错误 | `401` 未认证 / `400` URL 格式不合规 |

### 决策 5：JWT 与 token 策略

- 算法：`HS256`（对称，足够个人项目；生产可升 RS256）
- Access claims：`{ "sub": user_id, "type": "access", "exp": ..., "iat": ... }`
- Refresh：**不签 JWT**，直接生成 `secrets.token_urlsafe(64)` 作为不透明 token，服务端存哈希。理由：refresh 不需要 stateless（每次都查 DB 验状态）；不透明 token 撤销更直接。
- Access TTL：**15 分钟**
- Refresh TTL：**7 天**
- Refresh 旋转：见决策 3

### 决策 6：CORS

`backend/app/main.py` 用 `CORSMiddleware`，开发期允许 `http://localhost:5173`（Vite dev）和 GitHub Pages 域名（`https://<user>.github.io`）。生产域名上线时通过 `.env` 的 `CORS_ORIGINS` 列表化配置。

### 决策 7：配置与密钥

- `backend/.env`（git-ignored）：`JWT_SECRET`、`DATABASE_URL=sqlite:///./studypal.db`、`CORS_ORIGINS`、`ACCESS_TOKEN_TTL_MINUTES=15`、`REFRESH_TOKEN_TTL_DAYS=7`
- `backend/.env.example`（提交到仓库）：占位
- `Settings` 类用 pydantic-settings 读取并提供默认值；启动时 `JWT_SECRET` 缺失立刻报错退出

### 决策 8：测试策略

- `conftest.py` 提供 `client` fixture：覆盖 `get_db` 用 in-memory SQLite，每个测试隔离
- `test_auth.py`：register / login / refresh / logout 的 happy path + 关键错误（重复邮箱、密码错、过期 refresh、被撤销 refresh）
- `test_profile.py`：未认证 / 已认证 / PATCH avatar / 非法 avatar URL
- 覆盖率目标本变更不设硬指标，但所有 spec scenario 必有对应测试

### 决策 9：错误处理

- 业务异常：抛 `HTTPException(status_code, detail)`
- Pydantic 校验错误：FastAPI 默认 `422` + 字段级 detail，保留默认行为
- 鉴权失败：统一 `401 Unauthorized`，`WWW-Authenticate: Bearer` 头按 RFC 6750

### 决策 10：日志

stdlib `logging`，按级别（INFO 业务事件 / WARNING 鉴权失败 / ERROR 未预期异常）。本变更不接入结构化日志聚合（如 Loguru / OpenTelemetry），留给后续。

## Risks / Trade-offs

- **[风险] SQLite 在并发写下有锁** → 个人项目无问题；规模增长再迁 Postgres，Alembic 与 SQLAlchemy 已抽象
- **[风险] JWT_SECRET 泄露后历史 token 全部失效需重启** → 接受，规模小；生产环境秘钥管理另起变更
- **[风险] 不做速率限制可能被暴力破解** → 接受，已在 out-of-scope 标记；建议尽快起 `auth-hardening`
- **[风险] argon2-cffi 在某些极简部署平台需 C 编译器** → Fly.io 用 Docker 镜像无问题；本地用 wheels
- **[风险] refresh 旋转若客户端竞态请求会失败** → 客户端实现合并请求（mutex/promise dedup），本变更不处理
- **[权衡] 同步 SQLAlchemy 简单但首请求延迟略高** → 个人项目可忽略；瓶颈出现再迁 async
- **[权衡] CORS 白名单需要在前后端部署后调整** → 用环境变量配置避免改代码

## Migration Plan

**本地开发**：
1. `cd backend && python -m venv .venv && source .venv/bin/activate`（Windows 用 `.venv\Scripts\activate`）
2. `pip install -e .`（或 `pip install -r requirements.txt`）
3. 复制 `.env.example` → `.env`，填 `JWT_SECRET`（`python -c "import secrets; print(secrets.token_urlsafe(32))"`）
4. `alembic upgrade head` 创建表
5. `uvicorn app.main:app --reload` 启动，访问 `http://localhost:8000/docs` 查看 Swagger

**部署**（不在本变更范围，但流程建议）：
1. 选定平台（倾向 Fly.io）
2. 建 Dockerfile，挂持久卷给 SQLite 文件
3. 通过平台 secrets 注入 `JWT_SECRET`、`CORS_ORIGINS`
4. 部署后跑 `alembic upgrade head`
5. 前端 `auth-frontend` 变更接入时设置 `VITE_API_BASE`

**回滚**（详见 proposal）：删 `backend/` 目录 + 删 SQLite 文件 + 删环境变量。

## Open Questions

- **`openspec/config.yaml` 中"前后端统一 GitHub Pages"是错误声明**：本变更不修复（属配置变更，独立处理），但需要在 user-auth 落地前修正 config，否则与现实部署矛盾。建议起 `fix-deploy-config` 微变更。
- **是否需要 `/api/health` 端点**：design 默认不加，避免范围蔓延；若部署平台需要可未来加。
- **streak_days 与 level 字段在本变更中无写入路径**：仅暴露读取与默认值（0 / 1）。读 `GET /me` 永远返回初值——是否在 spec 中显式标注？倾向显式标，避免误解。
