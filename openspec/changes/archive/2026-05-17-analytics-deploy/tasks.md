## 1. 后端 - 数据模型与迁移

- [x] 1.1 在 `backend/app/models/` 新增 `study_session.py`、`achievement.py`、`user_achievement.py`，按 design.md 数据模型小节定义字段与外键
- [x] 1.2 在 `backend/app/schemas/analytics.py` 定义 Pydantic 响应模型：`StatsResponse`、`TrendsResponse`、`CalendarResponse`、`AchievementsResponse`
- [x] 1.3 生成 alembic 迁移 `0003_analytics.py`：建 3 张表、加索引 `idx_sessions_user_date`，校验 `alembic upgrade head` / `downgrade -1` 可双向跑通
- [x] 1.4 在 `backend/app/seeds/achievements.py` 写至少 5 条成就 seed（`first_steps`、`streak_7`、`hours_10`、`hours_50`、`sessions_100`），用 `INSERT OR IGNORE` 保证幂等
- **验证**：`alembic upgrade head && python -m app.seeds.achievements` 跑两次，第二次 achievements 行数不变；3 张表在 sqlite 中可见

## 2. 后端 - 服务层

- [x] 2.1 检查 `backend/app/services/` 已有服务，确认无 analytics 相关服务可复用，然后新建 `analytics_service.py`
- [x] 2.2 实现 `record_session(user_id, duration_seconds, topic, source)`：校验 duration ≥ 0，写入 `study_sessions`，返回 id；含外键失败的异常上抛
- [x] 2.3 实现 `get_stats(user_id)`：单 SQL 聚合 `total_hours` / `streak_days` / `sessions_week` / `unlocked_achievements`，含上一周期对比
- [x] 2.4 实现 `get_trends(user_id, range)`：按日期 GROUP BY，缺失日期在 Python 侧补 0 后返回
- [x] 2.5 实现 `get_calendar(user_id)`：返回 84 天数据 + intensity 映射（阈值见 design）
- [x] 2.6 新建 `achievement_service.py`：`evaluate(user_id)` 读取所有成就阈值、查询当前指标、新满足的 INSERT 到 `user_achievements`；`list_achievements(user_id)` 返回带 progress 的清单
- [x] 2.7 为 services 写单元测试 `backend/tests/test_analytics.py`：覆盖空数据、单用户单行、跨用户隔离、连续天数计算、日期补 0
- **验证**：`pytest backend/tests/test_analytics.py` 全部通过；测试覆盖 ≥ 80%

## 3. 后端 - API 层

- [x] 3.1 新建 `backend/app/api/analytics.py`，注册 4 个 GET 端点；全部依赖 `get_current_user`（复用 user-auth 的鉴权依赖）
- [x] 3.2 在 `app/main.py` 注册 `analytics_router` 与 `health_router`
- [x] 3.3 新建 `backend/app/api/health.py`：执行 `SELECT 1`，2s 超时，返回 200/503
- [x] 3.4 修改 `app/main.py` 的 CORS 中间件：从环境变量 `ALLOWED_ORIGINS` 读取，默认仅 `http://localhost:5173`
- [x] 3.5 写集成测试 `backend/tests/test_analytics_api.py`：401 未认证、跨用户隔离、422 非法 range、健康检查 200/503
- **验证**：本地 `uvicorn app.main:app --reload`，用浏览器 / curl 验证 4 个端点 + health 端点

## 4. 部署准备 - Dockerfile 与 fly.toml

- [x] 4.1 新建 `backend/Dockerfile`：多阶段（builder + runtime），基础镜像 `python:3.12-slim`，COPY 仅 `app/` 与 `alembic/`，CMD 跑 `alembic upgrade head && python -m app.seeds.achievements && uvicorn app.main:app --host 0.0.0.0 --port 8080`
- [x] 4.2 新建 `backend/.dockerignore`：排除 `__pycache__`、`.env`、`*.db`、`tests/`、`.venv/`
- [x] 4.3 新建 `backend/fly.toml`：app 名 `studypal-api`、internal_port 8080、`[[mounts]]` 挂 `studypal_data` 到 `/data`、`[[services.http_checks]]` 指向 `/api/health`、`auto_stop_machines=false`
- [x] 4.4 后端默认 `DATABASE_URL=sqlite:////data/studypal.db`（生产）；本地开发用 `.env` 覆盖为相对路径
- [ ] 4.5 本地 `docker build -t studypal-api backend && docker run -p 8080:8080 -e ALLOWED_ORIGINS=http://localhost:5173 studypal-api` 验证镜像可启动且健康检查 200
- **验证**：`curl http://localhost:8080/api/health` 返回 `{"status":"ok","db":"ok"}`

## 5. 部署 - Fly.io 首次上线

- [ ] 5.1 安装 flyctl，`flyctl auth login`，`flyctl launch --no-deploy --name studypal-api --region hkg`
- [ ] 5.2 `flyctl volumes create studypal_data --size 3 --region hkg`
- [ ] 5.3 `flyctl secrets set JWT_SECRET=<32+ char rand> ALLOWED_ORIGINS=https://<user>.github.io DEEPSEEK_API_KEY=<key>`（DeepSeek key 占位即可，ai-chat 落地时更新）
- [ ] 5.4 `flyctl deploy`，观察 release_command 跑通 alembic + seed
- [ ] 5.5 浏览器访问 `https://studypal-api.fly.dev/api/health` 验证 200
- **验证**：注册一个测试账号、登录拿 token、`curl https://studypal-api.fly.dev/api/analytics/stats -H "Authorization: Bearer <token>"` 返回 4 张空卡片

## 6. 前端 - API 客户端与 hooks

- [x] 6.1 在 `src/api/analytics.ts` 新增 `fetchStats` / `fetchTrends(range)` / `fetchCalendar` / `fetchAchievements`，复用 `src/api/client.ts`（auth-frontend 提供的 fetchWithAuth）
- [x] 6.2 类型定义 `src/types/analytics.ts`：与后端 Pydantic 模型一一对应
- [x] 6.3 新建 `src/hooks/useAnalyticsStats.ts` / `useTrends.ts` / `useStudyCalendar.ts` / `useAchievements.ts`，统一返回 `{data, loading, error, refetch}`，挂载时 fetch、unmount 时 abort
- [x] 6.4 在 `.env.example` 新增 `VITE_API_BASE_URL=http://localhost:8080`；在 `src/api/client.ts` 读取该变量作为 base URL（如已有则跳过）
- **验证**：`npm run typecheck` 通过；手写一个临时测试组件调用任一 hook，浏览器 console 看到 fetch 请求与正确 base URL

## 7. 前端 - 新组件

- [x] 7.1 新建 `src/components/dashboard/StudyCalendar.tsx`：12 × 7 grid，每格用 Tailwind `bg-emerald-{100,300,500,700,900}` 分 5 档；含 hover tooltip（用 `<title>` 或简单 absolute div）
- [x] 7.2 StudyCalendar 暗色变体：每档加 `dark:bg-emerald-{900,800,600,400,200}` 对偶配色
- [x] 7.3 StudyCalendar 错误态与加载骨架（与现有 panels 风格一致）
- [x] 7.4 新建 `src/components/dashboard/AchievementsPanel.tsx`：清单布局，已解锁项彩色 + 时间戳，未解锁灰度 + 进度条（`<div>` width 百分比）
- [x] 7.5 AchievementsPanel 排序：unlocked=true 先 + display_order 升序
- [x] 7.6 AchievementsPanel 空状态与错误态
- **验证**：用 mock 数据手动渲染两个组件（Storybook 风格或临时路由），桌面 / 移动 / 暗色三套样式都正常

## 8. 前端 - Dashboard 接入与 sidebar 改造

- [x] 8.1 修改 `src/data/study/navigation.ts`：菜单缩减为 3 项，加 `path` 字段（`/`、`/chat`、`/goals`），更新 `NavItem` 类型
- [x] 8.2 修改 `src/components/dashboard/Sidebar.tsx`：每项渲染为 `react-router` `NavLink`，活跃态用 NavLink className 函数；保留空数组占位逻辑
- [x] 8.3 修改 `src/components/dashboard/StatsCards.tsx`：从 mock import 改为 `useAnalyticsStats()`；增加加载骨架、API 失败降级到 mock + "使用离线数据"标识
- [x] 8.4 修改 `src/components/dashboard/TrendChart.tsx`：用 `useTrends(range)`，切换按钮触发 setRange；失败显示错误占位与重试按钮
- [x] 8.5 修改 `src/components/dashboard/DashboardLayout.tsx`：在主区 grid 插入 StudyCalendar 与 AchievementsPanel；调整 grid 列数确保桌面 2-3 列、移动单列
- [x] 8.6 新建 `src/pages/GoalsPage.tsx`：最小占位（页面标题 + 「即将到来」说明）
- [x] 8.7 修改 `src/App.tsx`：注册 `/goals` 路由（包在 ProtectedRoute 内）
- **验证**：本地 `npm run dev` + 后端 docker，登录后看到 dashboard，3 个新面板有真实数据、sidebar 跳转生效、暗色模式正常；首屏 < 2 秒

## 9. 前端 - CI 流水线

- [x] 9.1 新建 `.github/workflows/deploy-frontend.yml`：触发条件 `paths: [src/**, vite.config.ts, package.json, package-lock.json]`；jobs：`npm ci → npm run build`（注入 `VITE_API_BASE_URL` Secret）→ `peaceiris/actions-gh-pages@v3` 推 `dist/` 到 `gh-pages`
- [ ] 9.2 在 GitHub repo Settings → Secrets 配置 `VITE_API_BASE_URL=https://studypal-api.fly.dev`
- [ ] 9.3 启用 GitHub Pages（source = `gh-pages` 分支）
- [ ] 9.4 触发首次部署：在 `main` 上做一个无害 commit 推送，观察 workflow 成功并产物可访问
- **验证**：浏览器访问 `https://<user>.github.io/my-website/`，登录、看到真实数据；产物 `dist/assets/*.js` 中 grep 到 `studypal-api.fly.dev`

## 10. 后端 - CI 流水线

- [ ] 10.1 在 Fly.io dashboard 生成 `FLY_API_TOKEN`，写入 GitHub Secret
- [x] 10.2 新建 `.github/workflows/deploy-backend.yml`：触发条件 `paths: [backend/**]`；jobs：`superfly/flyctl-actions/setup-flyctl@master` + `flyctl deploy --remote-only --config backend/fly.toml`
- [ ] 10.3 做一个 backend 文件无害 commit 推送，验证 workflow 触发 Fly.io 部署成功
- **验证**：Fly.io dashboard 看到新 release；`/api/health` 仍 200

## 11. 文档与配置同步

- [x] 11.1 修改 `openspec/config.yaml` 的"部署"段：从"前后端统一 GitHub Pages"改为"前端 GitHub Pages（base path /my-website/）+ 后端 Fly.io（studypal-api.fly.dev）"
- [x] 11.2 新建 / 扩充 `backend/README.md` "部署" 小节：本地 docker、Fly.io secrets、回滚命令
- [x] 11.3 在仓库根 `README.md` 添加 "Live demo" 链接（前端 Pages URL）
- **验证**：阅读 README，按上面步骤能在新机器从零跑起前后端

## 12. 端到端验收

- [ ] 12.1 新机器克隆仓库，按 README 跑 `npm install && npm run dev` + `docker run` 后端，登录 demo 账号验证 4 个新端点
- [ ] 12.2 浏览器访问线上 GitHub Pages：注册新账号、看到 4 个空面板、用 `INSERT INTO study_sessions` 手动塞 10 条数据后刷新，看到日历点亮、统计变化、成就解锁
- [ ] 12.3 关闭后端（`flyctl scale count 0`）验证前端降级到离线 mock 数据 + 「使用离线数据」标识；重新拉起后端验证恢复
- [ ] 12.4 暗色模式切换：日历、成就、统计卡片色彩正确
- [ ] 12.5 移动端（< 768px）：sidebar 折叠、主区面板单列堆叠
- **验证**：上述全部通过；用户可以从域名访问全套功能

## 13. 已知依赖与并行协调

- [ ] 13.1 与 ai-chat 变更协调 Sidebar.tsx 编辑窗口：ai-chat 合入后再开始 8.2；如需提前可在 ai-chat 分支 rebase 此变更
- [ ] 13.2 ai-chat 后端 chat 端点完成 assistant 回复时，调用 `analytics_service.record_session(...)`（写入 hook 的实现归属 ai-chat 变更；本变更只暴露 service 函数与契约）
- [ ] 13.3 若 ai-chat 仍未合入，临时用 seed 脚本 `python -m app.seeds.dev_sessions <user_id>` 塞测试数据让前端可演示

## 14. Out-of-Scope 检查（红线）

- [x] 14.1 确认本变更未引入：实时通知、数据导出、Postgres 迁移、成就动画、自定义域名、横向扩展
- [ ] 14.2 若实现中发现需要这些功能，停止并新开变更（不在 analytics-deploy 内做）
