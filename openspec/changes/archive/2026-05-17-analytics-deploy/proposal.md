## Why

Dashboard 当前的统计卡片、趋势图、目标清单全部消费 `src/data/study/*.ts` 的硬编码 mock，用户看到的不是"自己的学习状态"。同时全栈系统从未真正上线——前端虽已部署至 GitHub Pages，但后端（user-auth / user-profile / ai-chat 即将落地的服务）仍只在本地跑过。本变更把 Dashboard 接到真实 FastAPI 聚合接口，新增学习日历与成就两个驱动留存的面板，并把后端首次部署到 Fly.io、前端建立 GitHub Actions 自动发布管线，让产品具备"可用的全栈在线服务"基线能力。

## What Changes

- 新增后端学习数据采集与聚合：`study_sessions` / `achievements` / `user_achievements` 三张表，配套 FastAPI REST 端点（写入会话 / 读取日历 / 读取成就 / 读取聚合统计）
- 新增前端 `StudyCalendar` 组件：GitHub-style 热力图，展示最近 12 周每日学习时长强度
- 新增前端 `AchievementsPanel` 组件：展示成就清单（已解锁高亮 + 进度条）
- 修改 Dashboard 主区面板组合：新增「日历」与「成就」两面板，与现有「统计卡片 / 每日目标 / AI 建议 / 趋势图」并存
- **BREAKING** 修改 `study-dashboard` 的数据来源：统计卡片与趋势图从 `src/data/study/{stats,trends}.ts` mock 切换到 `GET /api/analytics/*` 接口；mock 模块降级为"未登录态 fallback"
- 修改侧边栏导航顺序与命名：从当前 ≥4 项的菜单替换为「学习数据」「AI 对话建议」「学习目标」**3 项**，其中"AI 对话建议"复用 ai-chat 变更引入的 `/chat` 路由
- 新增部署能力：
  - 后端：`backend/Dockerfile` + `backend/fly.toml`，Fly.io 单机部署，挂载 3GB volume 持久化 SQLite 文件
  - 前端：`.github/workflows/deploy-frontend.yml`，push 到 `main` 触发 `npm run build` 并发布至 `gh-pages` 分支
  - 环境分离：前端构建期注入 `VITE_API_BASE_URL`（GitHub Secret 管理），后端读取 `DATABASE_URL` / `JWT_SECRET`（Fly.io secrets 管理）
  - 后端新增 `GET /api/health` 健康检查端点供 Fly.io 探针调用

## Capabilities

### New Capabilities
- `learning-analytics`: 学习会话写入、日历聚合、成就解锁判定、用户成就读取；以 user_id 隔离；提供给 Dashboard 消费的 4 个 REST 端点
- `deployment`: 后端 Fly.io 容器化部署与持久卷管理、前端 GitHub Actions CI 流水线、环境变量与 secrets 分离、健康检查与基础可观测性

### Modified Capabilities
- `study-dashboard`:
  - 「左侧导航栏」要求：菜单项从"≥4 项静态条目"改为"≥3 项可跳转条目"，且固定顺序为「学习数据 / AI 对话建议 / 学习目标」
  - 「数据统计卡片」要求：数据源从 `src/data/study/stats.ts` 改为 `GET /api/analytics/stats`；mock 仅作未登录 fallback
  - 「学习趋势图」要求：数据源从 `src/data/study/trends.ts` 改为 `GET /api/analytics/trends?range=week|month`
  - 新增「学习日历面板」与「成就系统面板」两条 Requirement

## Impact

- **后端新增**
  - `backend/app/models/study_session.py` / `achievement.py` / `user_achievement.py`
  - `backend/app/schemas/analytics.py`
  - `backend/app/services/analytics_service.py`（聚合查询）
  - `backend/app/services/achievement_service.py`（解锁判定）
  - `backend/app/api/analytics.py`（4 端点）
  - `backend/app/api/health.py`（健康检查）
  - `backend/alembic/versions/0003_analytics.py` 迁移
  - `backend/app/seeds/achievements.py`：成就元数据 seed
  - `backend/tests/test_analytics.py` / `test_achievements.py`
- **前端新增**
  - `src/components/dashboard/StudyCalendar.tsx`
  - `src/components/dashboard/AchievementsPanel.tsx`
  - `src/api/analytics.ts`（消费 4 端点；复用 auth-frontend 的 fetch 封装与 401 自动 refresh）
  - `src/hooks/useAnalytics.ts`（React Query / SWR-style 加载与缓存；不引入新依赖，沿用 fetch + useState 模式）
- **前端修改**
  - `src/data/study/navigation.ts`：菜单项缩减为 3 项并标注 `path`
  - `src/components/dashboard/Sidebar.tsx`：3 项可跳转
  - `src/components/dashboard/DashboardLayout.tsx`：grid 中插入两块新面板
  - `src/components/dashboard/StatsCards.tsx` / `TrendChart.tsx`：mock 切换为 API
  - `.env.example`：新增 `VITE_API_BASE_URL`
- **部署新增**
  - `backend/Dockerfile`（多阶段，python:3.12-slim）
  - `backend/fly.toml`
  - `.github/workflows/deploy-frontend.yml`
  - `.github/workflows/deploy-backend.yml`（push 到 main 且 `backend/**` 有改动时触发 `flyctl deploy`）
  - `backend/.dockerignore`
- **配置文档**
  - 修改 `openspec/config.yaml` 部署描述：从"前后端统一 GitHub Pages"改为"前端 GitHub Pages + 后端 Fly.io"
  - 新增 `backend/README.md` 部署小节
- **构建影响**
  - 前端 bundle 预计增加 ~6 KB gzip（StudyCalendar 自绘 grid，不引入 chart 库）
  - 后端 docker 镜像首次推送约 80 MB
- **安全**
  - 所有 `/api/analytics/*` 端点 SHALL 由 Bearer access_token 保护
  - 所有查询 SHALL 强制 `WHERE user_id = current_user.id`，禁止跨用户读取
  - Fly.io secrets：`JWT_SECRET` / `DEEPSEEK_API_KEY`（沿用 ai-chat）；不出现在 git
- **CORS**：后端 `app.add_middleware(CORSMiddleware)` 的 `allow_origins` 新增 GitHub Pages 域名

## Out-of-Scope（明确不做）

- ❌ 实时通知（成就解锁不推送，下次刷新 / 进入页面时再加载）
- ❌ 数据导出（无 CSV / JSON 下载入口）
- ❌ 学习会话的人工补录界面（数据从 ai-chat 完成消息时自动写入，本变更只提供 API 与 hooks）
- ❌ 成就解锁动画 / Toast（仅静态 UI 状态切换）
- ❌ 日历点击进入"当日详情"页（仅 hover tooltip）
- ❌ 多用户排行榜 / 社交对比
- ❌ 后端横向扩展（单机 Fly.io 部署即可，不做多副本与读写分离）
- ❌ Postgres / 托管 DB 迁移（继续 SQLite + 持久卷）
- ❌ 蓝绿发布 / 灰度（直接 rolling deploy）
- ❌ 自定义域名（用 `*.fly.dev` 与 `*.github.io` 默认域名）

## 回滚方案

1. **Git**：`test-dev` 分支开发；未合入即回滚；合入后用 `git revert <merge-sha>` 回退新增文件
2. **数据库**：`alembic downgrade -1` 删除 `study_sessions` / `achievements` / `user_achievements` 三张表；不触碰 `users` / `conversations` / `messages`
3. **前端**：
   - 把 `StatsCards.tsx` / `TrendChart.tsx` 的 API 调用回退为 import mock 即恢复原行为
   - 删除 `StudyCalendar` / `AchievementsPanel` 不影响其他面板
4. **后端部署**：`flyctl apps destroy <app-name>` 即可删除整个 Fly.io 应用，volume 一并销毁
5. **前端 CI**：禁用 `deploy-frontend.yml`（workflow_dispatch 临时关闭），手动 `npm run build` 仍可工作
6. **CORS**：删除 GitHub Pages 域名，回到本地开发 origin
