## Context

StudyPal 前端 Dashboard 已就位（study-dashboard spec），后端鉴权骨架在 user-auth / user-profile spec 中定义；同时 ai-chat 变更正在为 dashboard 接入对话能力。本变更承接两个目标：

1. **数据真实化**：把 Dashboard 的统计、趋势从硬编码 mock 切换到真实的 FastAPI 聚合接口；新增"学习日历"与"成就系统"两条留存驱动。
2. **首次上线**：把当前只在本地跑过的全栈系统（FastAPI + SQLite + React/Vite）真正部署到公网，建立 CI/CD 流水线。

关键约束：
- 后端是 FastAPI + SQLite，跑不了 GitHub Pages，必须换部署目标。
- 现有 study-dashboard spec 声明菜单 ≥4 项静态条目；本变更要把它改成 3 项可跳转。
- ai-chat 已在引入 `/chat` 路由与 sidebar 真链接，本变更必须兼容（"AI 对话建议"复用其路由）。
- 前端构建独立（CLAUDE.md 约束）：后端宕机时 `npm run build && gh-pages publish` 仍可工作。

## Goals / Non-Goals

**Goals:**
- 后端提供 4 个 `/api/analytics/*` 聚合端点，DB 侧用 SQL 聚合而非应用层循环。
- 前端 Dashboard 在已登录态下首屏 < 2 秒可看到日历、成就、统计三块真实数据。
- 后端首次部署到 Fly.io，SQLite 文件挂在 3GB 持久卷上，重启不丢数据。
- 前端 push 到 `main` 自动触发 GitHub Actions 构建并发布 GitHub Pages。
- 前端 / 后端 origin 不同，CORS、健康检查、secrets 管理三件事一次到位。
- 提供清晰回滚路径：DB 迁移 downgrade、Fly app destroy、CI 临时关闭。

**Non-Goals:**
- 不做实时通知 / WebSocket / SSE 主动推送（与 ai-chat 的 SSE 分离）。
- 不做数据导出、不做"补录学习会话" UI。
- 不引入 Redis / 消息队列 / Postgres / 容器编排。
- 不做多副本部署、读写分离、CDN 边缘缓存。
- 不做成就解锁的动画 / Toast / 推送。
- 不做自定义域名（用 `*.fly.dev` 与 `*.github.io` 默认域）。

## Decisions

### D1: 后端部署平台 = Fly.io

**选择**：Fly.io hobby tier，单 machine + 3GB persistent volume 挂 SQLite。

**对比**：
| 平台 | SQLite 持久化 | 免费层 | 部署体验 | 结论 |
|---|---|---|---|---|
| Fly.io | ✅ Volume 直挂 | ✅ shared-cpu-1x | flyctl deploy（CLI 一条命令） | **选用** |
| Render | ⚠️ Disk 仅付费层支持 | ❌ 免费层无持久盘 | git push 触发 | 不够 |
| Railway | ✅ | ❌ 已无免费层（$5/月起） | git push 触发 | 与目标"零成本上线"冲突 |
| 自托管 VPS | ✅ | 看 VPS | docker-compose | 运维成本高 |

**理由**：FastAPI + SQLite 是单进程单机模型，Fly.io 单 machine + volume 是该模型的最自然映射；免费 shared-cpu-1x 实例足够 demo 流量；`flyctl secrets` 管理 JWT_SECRET / DEEPSEEK_API_KEY 简单。

### D2: 前端 CI = GitHub Actions → gh-pages

**选择**：`.github/workflows/deploy-frontend.yml`，push 到 `main` 且 `src/**` 或 `vite.config.ts` / `package.json` 变化时触发 `npm ci → npm run build → peaceiris/actions-gh-pages` 推送到 `gh-pages` 分支。

**理由**：
- 现有部署目标本就是 GitHub Pages，迁移成本 = 零。
- `VITE_API_BASE_URL` 在构建期由 GitHub Secret 注入，不写进仓库。
- 后端宕机也不影响前端发布（满足"前端可独立 build & deploy"约束）。

**替代方案**：Vercel / Netlify 体验更好但引入第三方账号绑定；不必要。

### D3: SQLite 而非 Postgres

**选择**：继续 SQLite，挂 Fly volume。

**理由**：单用户量级；user-auth / ai-chat 已使用 SQLite；切 Postgres 会引入 alembic 配置、连接池、托管 DB 账单等次生复杂度。Out-of-scope 已明确"不做 Postgres 迁移"。

**风险**：单点磁盘故障会丢全部数据 → 缓解：每日 `flyctl ssh console` cron + `litestream`（**留作下一变更，本次不做**）。

### D4: 学习会话写入时机

**选择**：每次用户在 ai-chat 中"完成一条 assistant 回复"时（即 SSE 流结束），后端在 chat 端点尾部 hook 中写一条 `study_sessions` 记录（duration_seconds = 流式耗时, topic = 第一条 user message 截断）。

**对比**：
- 方案 A（选用）：服务端钩子写入 → 数据可靠、用户无感
- 方案 B：前端心跳轮询计时 → 复杂度高且不准
- 方案 C：暴露 `POST /api/sessions` 让前端调 → 给前端写入权 = 用户可篡改时长

**理由**：B、C 都引入信任问题或工程复杂度；A 数据最干净，但**依赖 ai-chat 变更先合入**（在 tasks Phase 2 中显式标注）。

**回退**：如果 ai-chat 暂未合入，先用 mock 数据 seed `study_sessions`，让前端 / API 链路可验证；本变更**不**实现 ai-chat 的 hook，只声明 hook 契约写在 design 中供 ai-chat tasks.md 引用。

### D5: 成就解锁判定 = 读时计算，而非写时持久化

**选择**：`user_achievements` 表只缓存"已解锁的成就 id + 解锁时间"；判定逻辑在 `achievement_service.evaluate(user_id)` 中按 sql 查询当前指标（如 `streak_days`、`total_sessions`），与 `achievements` seed 中的阈值比对，新解锁的写入 `user_achievements`。

**理由**：
- 成就规则会演化，写时持久化的解锁状态难以重算。
- 读时计算 + 缓存解锁时间的混合方案，既保证规则可改，又保留"首次解锁时间"事实。
- 调用频次低（用户每次刷 Dashboard 触发一次），无性能问题。

**触发时机**：`GET /api/analytics/achievements` 调用时同步执行 `evaluate()`；不需要后台任务。

### D6: 日历视图渲染 = 纯 div grid，不引入 chart 库

**选择**：StudyCalendar 自绘 `12 行 × 7 列` 的 Tailwind grid，每格背景色根据 duration_seconds 分 5 档（0 / 1-15min / 15-60min / 1-3h / 3h+）。

**理由**：
- 引入 recharts / nivo 体积 +50KB gzip，不值。
- GitHub 风格热力图本质就是 84 个 div，Tailwind 5 档色阶用 `bg-emerald-{100,300,500,700,900}` 即可。
- 暗色模式自动通过 `dark:bg-emerald-*` 适配。

### D7: 前端数据加载 = 自定义 hook + fetch + AbortController，不引 React Query

**选择**：`useAnalytics()` / `useAchievements()` / `useStudyCalendar()` 三个 hook，内部 `useEffect` + `useState`，挂载时 fetch，组件 unmount 时 abort。

**理由**：
- React Query 体积 ~12KB gzip + API 学习成本，对当前 3 个端点不划算。
- auth-frontend 已有 fetch 封装含 401 自动 refresh，直接复用。
- 后续若端点数 > 8 再考虑引入。

### D8: 侧边栏菜单从 4 项降为 3 项 = 显式 BREAKING

study-dashboard spec 当前要求 "≥ 4 个菜单项"。本变更把菜单语义化为 3 项主导航（学习数据 / AI 对话建议 / 学习目标）。

**理由**：
- 用户明确要求 3 项。
- 4 项中第 4 项原本是占位（"设置" / "帮助" 之类无目标项），删除不损失功能。
- 这是 spec 级变更，必须在 specs/study-dashboard 的 delta spec 中显式覆盖原 Requirement。

## API 端点规范

所有端点 base URL = `<API_BASE>/api`，所有 `/analytics/*` 端点 SHALL 要求 `Authorization: Bearer <access_token>`。错误响应统一 `{"detail": "<message>"}`。

### `POST /api/analytics/sessions`（内部，仅 ai-chat 后端调用）
**用途**：写入一条学习会话。本变更**不**暴露给前端；ai-chat 后端服务在完成 assistant 回复时同进程调用 service 函数（不走 HTTP）。spec 中以"服务端契约"形式声明，不算公开 API。

### `GET /api/analytics/stats`
**用途**：返回顶部统计卡片所需的 4 个指标。

**请求**：无 query 参数。

**响应 200**：
```json
{
  "cards": [
    {"id":"total_hours","label":"累计学习","value":42.5,"unit":"h","trend":+12.3},
    {"id":"streak_days","label":"连续天数","value":7,"unit":"天","trend":+1},
    {"id":"sessions_week","label":"本周会话","value":18,"unit":"次","trend":-2},
    {"id":"unlocked_achievements","label":"成就解锁","value":5,"unit":"个","trend":+1}
  ]
}
```
- `trend` = 与上一周期对比的差值；null 表示无可比数据
- 字段缺失时 value 返回 null，前端按 study-dashboard spec 渲染 "—"

### `GET /api/analytics/trends?range=week|month`
**用途**：返回趋势图数据点。

**响应 200**：
```json
{
  "range": "week",
  "points": [
    {"date":"2026-05-11","duration_seconds":3600},
    {"date":"2026-05-12","duration_seconds":0},
    ...
  ]
}
```
- `range=week` 返回最近 7 天；`range=month` 返回最近 30 天
- 日期缺失记录返回 `duration_seconds=0`，由后端补齐
- 错误：`range` 不在枚举内 → `422`

### `GET /api/analytics/calendar`
**用途**：返回最近 12 周（84 天）每日学习时长，供 StudyCalendar 渲染热力图。

**响应 200**：
```json
{
  "start_date":"2026-02-22",
  "end_date":"2026-05-17",
  "days": [
    {"date":"2026-02-22","duration_seconds":0,"intensity":0},
    {"date":"2026-02-23","duration_seconds":1200,"intensity":2},
    ...
  ]
}
```
- `intensity` ∈ `{0,1,2,3,4}`，由后端按阈值映射（0 / <15min / <1h / <3h / ≥3h）
- 84 个点固定返回，缺失日期补 0

### `GET /api/analytics/achievements`
**用途**：返回成就清单（含未解锁），同时触发解锁评估。

**响应 200**：
```json
{
  "items": [
    {
      "id":"first_steps",
      "title":"初次学习",
      "description":"完成 1 次 AI 学习会话",
      "icon":"sparkles",
      "unlocked": true,
      "unlocked_at":"2026-05-12T09:31:00Z",
      "progress": {"current":1,"target":1}
    },
    {
      "id":"streak_7",
      "title":"七日连续",
      "description":"连续学习 7 天",
      "unlocked": false,
      "unlocked_at": null,
      "progress": {"current":3,"target":7}
    }
  ]
}
```
- `progress.current` ≥ `target` 但 `unlocked` 仍为 false 不会出现（评估同步执行）
- 成就元数据从 `achievements` 表读，由 seed 文件初始化

### `GET /api/health`
**用途**：Fly.io 健康检查探针使用。

**响应 200**：`{"status":"ok","db":"ok"}`
**响应 503**：DB 不可达时 `{"status":"degraded","db":"error"}`
- 实现：执行 `SELECT 1`，超时 2s 视为 degraded
- 不要求认证

## 数据模型

```sql
-- study_sessions
CREATE TABLE study_sessions (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  duration_seconds INTEGER NOT NULL CHECK (duration_seconds >= 0),
  topic       TEXT,                              -- 由 ai-chat 截断的首条 user message
  source      TEXT NOT NULL DEFAULT 'ai_chat',   -- 'ai_chat' / 'manual' / 'seed'
  created_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_sessions_user_date ON study_sessions(user_id, created_at);

-- achievements (静态 seed)
CREATE TABLE achievements (
  id          TEXT PRIMARY KEY,                  -- e.g. 'first_steps'
  title       TEXT NOT NULL,
  description TEXT NOT NULL,
  icon        TEXT NOT NULL,                     -- lucide icon name
  metric      TEXT NOT NULL,                     -- 'total_sessions'|'streak_days'|'total_hours'
  threshold   INTEGER NOT NULL,
  display_order INTEGER NOT NULL DEFAULT 0
);

-- user_achievements
CREATE TABLE user_achievements (
  user_id        INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  achievement_id TEXT NOT NULL REFERENCES achievements(id) ON DELETE CASCADE,
  unlocked_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, achievement_id)
);
```

## 组件层级

```
App (BrowserRouter + AuthProvider)
└─ ProtectedRoute
   └─ Dashboard (existing)
      ├─ Sidebar (修改：3 项可跳转菜单)
      │  ├─ NavLink "学习数据"  → /
      │  ├─ NavLink "AI 对话建议" → /chat   (由 ai-chat 变更提供)
      │  └─ NavLink "学习目标"   → /goals   (本变更预留路由，渲染 Goals 占位页)
      └─ DashboardMain (修改：grid 增加两块面板)
         ├─ StatsCards          (修改：API 数据)
         ├─ StudyCalendar       (新增) ◄── useStudyCalendar()
         ├─ AchievementsPanel   (新增) ◄── useAchievements()
         ├─ TrendChart          (修改：API 数据)
         ├─ GoalsPanel          (existing)
         └─ AISuggestionsPanel  (existing, mock 不变)
```

数据流：
```
SQLite ──► analytics_service ──► /api/analytics/* ──► fetchWithAuth ──► useAnalytics hooks ──► 组件
                                                              │
                                                              └─ 401 → /api/auth/refresh → 重试 (复用 auth-frontend)
```

## Risks / Trade-offs

- **[Risk] Fly.io 单 machine 重启 = 全站短暂 5xx** → Mitigation：health check 健康前不接流量；用户极少时影响可忽略；后续可加只读副本（本变更不做）。
- **[Risk] SQLite 文件损坏 = 数据全失** → Mitigation：本变更不做备份；明确在 design 中标注，后续 `add-litestream-backup` 变更解决。
- **[Risk] Fly.io 免费层"非活跃 7 天自动 stop"** → Mitigation：machine `auto_stop_machines = false`；如果免费额度因此被吃完，自动 stop 是可接受退路。
- **[Risk] 前端构建期 `VITE_API_BASE_URL` 注入错误 = 前端全站 fetch 失败** → Mitigation：CI 中加 `npm run build` 后的 grep 校验产物里是否包含正确 base URL；本地用 `.env.local`，CI 用 Secret。
- **[Risk] CORS 配错 = 浏览器报错但本地 curl 正常** → Mitigation：CORS allow_origins 改为环境变量驱动；在 design 中明确 prod / dev 两套配置；任务里加"浏览器 e2e 烟囱测试"。
- **[Risk] ai-chat 与本变更并行开发，sidebar 编辑冲突** → Mitigation：ai-chat 已规划改 Sidebar.tsx；本变更**等 ai-chat 合入后再开始 Phase 2 前端任务**，避免 rebase 地狱（tasks.md 中标记依赖）。
- **[Risk] 成就 seed 与生产数据不一致** → Mitigation：seed 用 idempotent `INSERT OR IGNORE`；每次 deploy 时 alembic 之后跑 `python -m app.seeds.achievements`。
- **[Trade-off] 读时计算成就 vs 写时缓存**：读时计算简单但每次 Dashboard 加载多跑几条 SQL；当前数据量可接受，写时缓存等后续指标增多再说。

## Migration Plan

### 部署上线（首次）
1. 在 Fly.io 创建 app：`flyctl launch --no-deploy --name studypal-api`
2. 创建 volume：`flyctl volumes create studypal_data --size 3 --region <user-region>`
3. 设置 secrets：`flyctl secrets set JWT_SECRET=... DEEPSEEK_API_KEY=... ALLOWED_ORIGINS=https://<user>.github.io`
4. `flyctl deploy`（首次手动跑一次，确认 health check 通过）
5. 在 GitHub repo Settings → Secrets 配置 `FLY_API_TOKEN`、`VITE_API_BASE_URL=https://studypal-api.fly.dev`
6. 启用 GitHub Pages（source = `gh-pages` 分支）
7. push 到 `main` 触发首次自动部署，验证 dashboard 可登录、可看到日历 / 成就 / 趋势

### 数据迁移
- 新表 `study_sessions` / `achievements` / `user_achievements` 在 `alembic upgrade head` 时创建
- `achievements` seed 在 alembic 之后跑一次（CI 部署步骤 + 本地 `make seed`）
- 历史用户（如果已有）首次进入 Dashboard 时 `study_sessions` 为空，日历全 0，成就全未解锁 —— 符合预期

### 回滚
1. CI 失败：自动停止，不影响线上
2. Deploy 后发现问题：`flyctl releases list` → `flyctl deploy --image <prev-image>`
3. 灾难性：`flyctl apps destroy studypal-api`，前端 build 期检测到 API 不可达后渲染 mock fallback（StatsCards 已有此分支）

## Open Questions

- **Q1**：Fly.io 选哪个 region？默认 `hkg`（香港，国内 latency 友好），还是 `nrt`（东京，国际兼容）？→ **决议默认 hkg**，user 不接受时改为 `iad`。
- **Q2**：成就元数据中文文案是否要做 i18n 准备？→ **暂不**，全部硬编码中文；i18n 是独立变更。
- **Q3**：是否要为 Dashboard 引入 service worker 做 API 缓存？→ **不**，与 D7 一致，保留为后续变更。
