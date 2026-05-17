# deployment Specification

## Purpose
后端容器化部署到 Fly.io（SQLite + 持久卷）、前端通过 GitHub Actions 自动发布至 GitHub Pages、CI 流水线与 secrets / 环境变量分离、健康检查与 CORS 配置。

## Requirements

### Requirement: 后端容器化
后端 SHALL 提供 `backend/Dockerfile`，能基于 `python:3.12-slim` 构建可启动 FastAPI 服务的镜像。镜像 SHALL 在 8080 端口监听 HTTP，并以 `uvicorn` 作为入口。

#### Scenario: 本地构建与启动
- **WHEN** 在 `backend/` 目录执行 `docker build -t studypal-api .`
- **THEN** 构建 SHALL 成功结束（exit 0）
- **AND** 运行 `docker run -p 8080:8080 studypal-api` 后 SHALL 能通过 `curl http://localhost:8080/api/health` 收到 200

#### Scenario: 镜像不包含 secrets
- **WHEN** 在构建后的镜像中检查文件系统
- **THEN** SHALL NOT 包含 `.env`、`*.db`、`alembic_versions` 之外的本地 SQLite 文件
- **AND** SHALL NOT 内置任何 `JWT_SECRET` / `DEEPSEEK_API_KEY` 明文

#### Scenario: 构建失败可读
- **WHEN** Dockerfile 依赖安装步骤失败
- **THEN** docker 构建 SHALL 返回非 0 exit code
- **AND** 错误日志 SHALL 直接定位到失败的 `pip install` 或 `apt-get` 步骤

---

### Requirement: 健康检查端点
后端 SHALL 提供 `GET /api/health` 端点，返回服务自身与数据库连通性状态，不要求认证。

#### Scenario: 服务与 DB 都正常
- **WHEN** GET `/api/health`
- **THEN** 响应 SHALL 为 `200 OK`
- **AND** 响应体 SHALL 等于 `{"status":"ok","db":"ok"}`

#### Scenario: DB 不可达
- **GIVEN** SQLite 文件被设为只读且无法读取
- **WHEN** GET `/api/health`
- **THEN** 响应 SHALL 为 `503 Service Unavailable`
- **AND** 响应体 SHALL 等于 `{"status":"degraded","db":"error"}`

#### Scenario: DB 检查超时
- **GIVEN** DB 查询 `SELECT 1` 耗时 > 2s
- **WHEN** GET `/api/health`
- **THEN** 响应 SHALL 为 `503 Service Unavailable`

#### Scenario: 未认证可访问
- **WHEN** GET `/api/health` 不带 Authorization 头
- **THEN** 响应 SHALL 不为 `401`（健康检查必须对探针匿名开放）

---

### Requirement: Fly.io 后端部署
仓库 SHALL 包含 `backend/fly.toml`，描述：监听端口 8080、挂载持久卷 `studypal_data` 到 `/data`、健康检查路径 `/api/health`、`auto_stop_machines=false`。环境变量 SHALL 通过 `flyctl secrets` 注入，不进入 git。

#### Scenario: 配置完整
- **WHEN** 检查 `backend/fly.toml`
- **THEN** SHALL 包含 `[[mounts]]` 段，`source = "studypal_data"`，`destination = "/data"`
- **AND** SHALL 包含 `[[services.http_checks]]`（或 `[[http_service.checks]]`），`path = "/api/health"`
- **AND** 内部端口 SHALL 为 8080

#### Scenario: SQLite 路径指向持久卷
- **WHEN** 后端启动读取 `DATABASE_URL` 环境变量
- **THEN** 默认值 SHALL 为 `sqlite:////data/studypal.db`（落在挂载卷上）
- **AND** Fly.io 重启后数据 SHALL 不丢失

#### Scenario: secrets 仅在运行期生效
- **WHEN** 检查仓库 `backend/fly.toml` 与 `backend/Dockerfile`
- **THEN** 不 SHALL 出现 `JWT_SECRET` 或 `DEEPSEEK_API_KEY` 的明文值
- **AND** 这些 secrets SHALL 仅通过 `flyctl secrets set` 注入

---

### Requirement: 前端 CI 流水线
仓库 SHALL 包含 `.github/workflows/deploy-frontend.yml`：在 `main` 分支 push 且 `src/**`、`vite.config.ts`、`package.json`、`package-lock.json` 任一变化时触发；流水线 SHALL 执行 `npm ci → npm run build → 推送 dist/ 到 gh-pages 分支`。构建期 SHALL 从 GitHub Secret 读取 `VITE_API_BASE_URL` 并写入环境变量。

#### Scenario: 正常发布
- **GIVEN** GitHub Secret `VITE_API_BASE_URL=https://studypal-api.fly.dev`
- **WHEN** 提交触碰 `src/App.tsx` 的 commit 推送到 `main`
- **THEN** workflow SHALL 自动启动
- **AND** 构建产物 SHALL 推送到 `gh-pages` 分支
- **AND** 产物中 `dist/assets/*.js` SHALL 包含字符串 `studypal-api.fly.dev`

#### Scenario: 非 src 改动不触发
- **WHEN** push 仅修改 `README.md`
- **THEN** workflow SHALL NOT 运行 build / deploy step

#### Scenario: 构建失败阻断发布
- **WHEN** `npm run build` 因 TS 错误失败
- **THEN** workflow SHALL 以非 0 退出
- **AND** `gh-pages` 分支 SHALL 保持上一次成功发布的内容不变

#### Scenario: Secret 缺失
- **GIVEN** 仓库未配置 `VITE_API_BASE_URL` Secret
- **WHEN** workflow 运行
- **THEN** workflow SHALL 在 build step 之前以可读错误失败（提示 Secret 名）
- **AND** SHALL NOT 把构建产物推到 `gh-pages`

---

### Requirement: 后端 CI 流水线
仓库 SHALL 包含 `.github/workflows/deploy-backend.yml`：在 `main` 分支 push 且 `backend/**` 任一变化时触发 `flyctl deploy`。`FLY_API_TOKEN` SHALL 从 GitHub Secret 读取。

#### Scenario: 正常部署
- **GIVEN** GitHub Secret `FLY_API_TOKEN` 已配置
- **WHEN** 触碰 `backend/app/api/analytics.py` 的 commit 推送到 `main`
- **THEN** workflow SHALL 运行 `flyctl deploy --remote-only`
- **AND** Fly.io 应用 SHALL 在 5 分钟内完成新版本切换

#### Scenario: 仅前端改动不触发后端部署
- **WHEN** push 仅修改 `src/**`
- **THEN** `deploy-backend.yml` workflow SHALL NOT 运行

#### Scenario: flyctl 部署失败
- **WHEN** `flyctl deploy` 在 release_command 阶段失败（如 alembic 报错）
- **THEN** workflow SHALL 失败
- **AND** Fly.io SHALL 保留上一个版本继续服务（不切流量）

---

### Requirement: CORS 配置
后端 SHALL 通过 `CORSMiddleware` 仅允许来自 `ALLOWED_ORIGINS` 环境变量列出的来源调用；默认 SHALL 包含 GitHub Pages 域名（生产）与 `http://localhost:5173`（开发）。

#### Scenario: 允许的来源
- **GIVEN** `ALLOWED_ORIGINS="https://user.github.io,http://localhost:5173"`
- **WHEN** 浏览器从 `https://user.github.io` 发起 `POST /api/auth/login` 预检请求
- **THEN** 响应 `Access-Control-Allow-Origin` SHALL 等于 `https://user.github.io`

#### Scenario: 拒绝未列出来源
- **WHEN** 浏览器从 `https://evil.example.com` 发起预检
- **THEN** 响应 SHALL NOT 包含 `Access-Control-Allow-Origin: https://evil.example.com`
- **AND** 浏览器侧 SHALL 因 CORS 校验失败拒绝继续请求

#### Scenario: 环境变量未设置
- **GIVEN** `ALLOWED_ORIGINS` 未设置
- **WHEN** 后端启动
- **THEN** 默认值 SHALL 仅含 `http://localhost:5173`（不允许任何线上前端）

---

### Requirement: 数据库迁移与 seed
部署流程 SHALL 在每次启动后端容器时自动执行 `alembic upgrade head`，并随后执行成就 seed `python -m app.seeds.achievements`。seed SHALL 为幂等（重复执行不产生重复行）。

#### Scenario: 首次部署
- **GIVEN** Fly volume 初始为空，无 SQLite 文件
- **WHEN** 容器启动
- **THEN** alembic SHALL 创建所有表（含本变更的 3 张新表）
- **AND** `achievements` 表 SHALL 至少含 3 条 seed 记录（包括 `first_steps`、`streak_7`、`hours_10`）

#### Scenario: 已有数据时重新部署
- **GIVEN** SQLite 已有用户与成就数据
- **WHEN** 容器重启执行 seed
- **THEN** `achievements` 表行数 SHALL 不变（INSERT OR IGNORE）
- **AND** 用户原有的 `user_achievements` 行 SHALL NOT 被改动

#### Scenario: alembic 失败
- **WHEN** alembic upgrade 抛出错误（如迁移文件冲突）
- **THEN** 容器 SHALL 退出非 0 exit code
- **AND** Fly.io SHALL 保留上一个版本继续服务

---

### Requirement: 配置文档同步
`openspec/config.yaml` 的部署描述 SHALL 在本变更归档时被更新，由"前后端统一 GitHub Pages"改为反映新架构。

#### Scenario: 文档与实现一致
- **WHEN** 检查归档后的 `openspec/config.yaml`
- **THEN** "部署" 字段 SHALL 描述：前端 GitHub Pages（base path `/studypal/`），后端 Fly.io（`https://<app>.fly.dev`）
- **AND** SHALL NOT 留下"前后端统一 GitHub Pages"的陈旧描述
