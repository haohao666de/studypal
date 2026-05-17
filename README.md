# StudyPal

> 个人品牌站 → 全栈 AI 学习平台

- **前端**：React 19 + Vite 7 + TypeScript + Tailwind CSS v4
- **后端**：FastAPI + SQLite + JWT 鉴权（详见 [`backend/README.md`](./backend/README.md)）

## Live

- 前端：`https://<your-username>.github.io/my-website/` *(填入实际部署后的 URL)*
- 后端 API：`https://studypal-api.fly.dev` *(部署到 Fly.io)*
- 健康检查：`https://studypal-api.fly.dev/api/health`

## Local Development

```bash
# 1. 前端
npm install
cp .env.example .env.development
# 把 VITE_API_BASE_URL 指向本地后端，如 http://localhost:8000
npm run dev

# 2. 后端（另开终端）
cd backend
python -m venv .venv && .venv/Scripts/activate   # Windows
pip install -e ".[dev]"
cp .env.example .env
alembic upgrade head
python -m app.seeds.achievements
uvicorn app.main:app --reload --port 8000
```

## Build & Deploy

```bash
# 前端构建
npm run build

# 手动部署到 GitHub Pages（可选——CI 已自动化）
npm run deploy
```

`push` 到 `main` 触发：

| 改动                          | 工作流                                  | 目标               |
| ----------------------------- | --------------------------------------- | ------------------ |
| `src/**` / `vite.config.ts`   | `.github/workflows/deploy-frontend.yml` | GitHub Pages       |
| `backend/**`                  | `.github/workflows/deploy-backend.yml`  | Fly.io             |

## Tech & Conventions

- **OpenSpec**：所有功能变更走 `openspec/changes/` 流程，规范以中文 + RFC 2119 写
- **TypeScript** 严格模式，函数式组件
- **Tailwind v4** 暗色模式：`<html>` 切换 `.dark` class
- 详细规则见 [`CLAUDE.md`](./CLAUDE.md)
