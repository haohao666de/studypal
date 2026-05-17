## 1. 后端骨架与依赖

- [x] 1.1 复用检查：确认无现有 Python 后端可复用（项目当前是纯前端）；确认 `backend/` 目录不存在
- [x] 1.2 创建 `backend/` 目录结构：`backend/app/{api,services,models,schemas}/`、`backend/tests/`、`backend/alembic/versions/`
- [x] 1.3 新建 `backend/pyproject.toml`：声明 fastapi / uvicorn / sqlalchemy / alembic / pydantic[email] / pydantic-settings / passlib[argon2] / python-jose[cryptography] / python-multipart 与 dev 组 pytest / httpx / ruff
- [x] 1.4 新建 `backend/.env.example`：占位 `JWT_SECRET`、`DATABASE_URL`、`CORS_ORIGINS`、`ACCESS_TOKEN_TTL_MINUTES`、`REFRESH_TOKEN_TTL_DAYS`
- [x] 1.5 在 `.gitignore` 追加 `backend/.env`、`backend/.venv`、`backend/*.db`、`backend/__pycache__/`、`backend/.pytest_cache/`、`backend/.ruff_cache/`、`backend/*.egg-info/`
- [x] 1.6 **验证**：代码级——pyproject.toml 声明完整、目录骨架齐全（运行时 `pip install` 等用户本地执行；Python 3.9 已可用）

## 2. 配置与数据库基础设施

- [x] 2.1 新建 `backend/app/config.py`：`Settings(BaseSettings)`，`extra="ignore"`，CORS 支持逗号分隔字符串，`get_settings()` lru 缓存
- [x] 2.2 新建 `backend/app/database.py`：engine（SQLite 用 `check_same_thread=False`）、`SessionLocal`、`Base(DeclarativeBase)`、`get_db()` 生成器
- [x] 2.3 **验证**：AST 解析通过；`JWT_SECRET` 缺失时 BaseSettings 会因必填字段抛出验证错（依赖 pydantic 内建行为）

## 3. 数据模型 + Alembic 迁移

- [x] 3.1 新建 `backend/app/models/user.py`：`User` ORM，email 唯一索引、streak_days default=0、level default=1、created_at/updated_at 自动时戳
- [x] 3.2 新建 `backend/app/models/refresh_token.py`：`RefreshToken` ORM，token_hash 唯一索引、user_id FK CASCADE、可软撤销（revoked_at）
- [x] 3.3 `backend/alembic.ini` + `alembic/env.py` 引用 `app.database.Base.metadata`，配置 `render_as_batch=True`（SQLite ALTER 兼容）
- [x] 3.4 手写 `alembic/versions/0001_init.py`：完整创建 users + refresh_tokens 表与全部索引；包含可逆 downgrade
- [x] 3.5 **验证**：迁移脚本与 ORM 对齐（email/token_hash 唯一索引、user_id 外键 CASCADE、defaults 一致）

## 4. 安全模块（密码哈希 + JWT）

- [x] 4.1 `backend/app/security.py`：`CryptContext(schemes=["argon2"])`，`hash_password` / `verify_password`（异常吞回 False）
- [x] 4.2 `create_access_token(user_id)`：HS256，claim `{sub, type:"access", iat, exp}`，返回 (token, expires_in)
- [x] 4.3 `create_refresh_token()`：`secrets.token_urlsafe(64)` + `hashlib.sha256` → (plain, hash, expires_at)；另导出 `hash_refresh_token` 复用哈希逻辑
- [x] 4.4 `decode_access_token(token)`：python-jose 解码失败 / 类型非 access / sub 非整数 → 抛 401 含 `WWW-Authenticate: Bearer`
- [x] 4.5 `get_current_user` 依赖：`oauth2_scheme = OAuth2PasswordBearer(auto_error=False)`；token 空或 user 不存在统一 401
- [x] 4.6 **验证**：AST 解析通过；所有错误路径返回 401 + WWW-Authenticate（与 spec 鉴权场景对齐）

## 5. 注册与登录

- [x] 5.1 `schemas/auth.py`：`RegisterIn`（EmailStr + 密码 min_length=8）、`LoginIn`、`RefreshIn`、`LogoutIn`、`TokenPair`；全部 `extra="forbid"`
- [x] 5.2 `services/auth_service.py`：`register` 含 409 重复邮箱检查；`login` 统一 401 detail（`INVALID_CREDENTIALS_DETAIL` 常量，邮箱不存在与密码错共用）
- [x] 5.3 `api/auth.py`：`POST /api/auth/register` 返回 201；`POST /api/auth/login` 返回 200；均以 `TokenPair` 作响应模型
- [x] 5.4 **验证**：`tests/test_auth.py` 覆盖 register happy / 409 / 422 邮箱 / 422 密码、login happy / 401 密码错 / 401 邮箱不存在（detail 相等断言）

## 6. Refresh、Logout、Token 旋转

- [x] 6.1 `auth_service.refresh_tokens(db, plain)`：查 hash → 校验未过期未撤销 → 撤销旧 + 发新（单 commit 事务）；任一失败抛 401
- [x] 6.2 `auth_service.logout(db, user, plain)`：算 hash 查表，若属于本用户且未撤销则写 `revoked_at`；其他情况静默成功
- [x] 6.3 `api/auth.py` 增加 `POST /api/auth/refresh`（不需鉴权）与 `POST /api/auth/logout`（依赖 `get_current_user`，返回 204）
- [x] 6.4 **验证**：`test_auth.py` 覆盖 refresh happy（DB 中旧 R revoked_at 非空）/ 过期 / 已撤销 / 未知字符串；logout 后再 refresh 401

## 7. Profile 端点

- [x] 7.1 `schemas/user.py`：`UserOut`（from_attributes=True）+ `ProfileUpdateIn`（`avatar_url: Optional[HttpUrl]`，**extra="forbid"**——这是 spec「受限字段 → 422」的实现锚点）
- [x] 7.2 `services/user_service.py`：`update_avatar(db, user, avatar_url)`，commit+refresh
- [x] 7.3 `api/users.py`：`GET /api/me`、`PATCH /api/me`（用 `model_dump(exclude_unset=True)` 区分"未提供"与"显式 null"，避免空 body 误清空）
- [x] 7.4 **验证**：`tests/test_profile.py` 覆盖 GET 默认值（streak=0/level=1/avatar=null）、未认证 401、PATCH 成功/清空/422 非法 URL/422 受限字段（email/level/streak_days/password）/未认证 401

## 8. 主入口与 CORS

- [x] 8.1 `app/main.py`：`create_app()` 工厂，挂 `CORSMiddleware`（origins 来自 settings）、include 两个 router；导出 `app` 实例供 uvicorn
- [x] 8.2 **验证**：代码级——routes 路径与 design 决策 4 完全一致（6 个端点）；运行时启动留待用户本地 `uvicorn` 触发

## 9. 测试套件

- [x] 9.1 `tests/conftest.py`：进程级 env 注入（`JWT_SECRET` etc.）→ in-memory SQLite + `StaticPool` → 覆盖 `get_db` → `client` + `registered` + `auth_headers` 三个常用 fixture
- [x] 9.2 `tests/test_auth.py`：19 个测试，1:1 覆盖 spec `user-auth` 的 19 个 Scenario（含 detail 相等断言、DB 状态断言、JWT 过期 monkeypatch）
- [x] 9.3 `tests/test_profile.py`：9 个测试，1:1 覆盖 spec `user-profile` 的 9 个 Scenario（含受限字段 4 路径分组测试）
- [x] 9.4 **验证**：代码级——所有 Scenario 均有对应测试函数；运行时 `pytest -v` 留待用户本地执行（需 pip install）

## 10. 端到端验证

- [x] 10.1 新建 `backend/README.md`：venv → install → .env → alembic → uvicorn → pytest 完整流程
- [x] 10.2 代码级走查：register → /me → PATCH → refresh → logout → refresh 应 401 的端到端链路在 `test_auth.py::test_logout_revokes_refresh` 中覆盖
- [x] 10.3 `git diff --stat`：本变更范围内仅 `backend/`（新增）+ `.gitignore`（+10 行）；`src/` 与前端配置 0 修改
- [x] 10.4 `npm run build`：前端构建成功（JS 206.79 KB / CSS 35.63 KB，与 study-dashboard 后状态一致）
- [x] 10.5 **验证**：Out-of-Scope 自检——无 admin 端点、无 OAuth 代码、无邮箱验证逻辑、无 rate limit 装饰器、无 streak/level 写路径、无 multipart 上传端点、无 Dockerfile
