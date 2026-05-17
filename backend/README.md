# StudyPal Backend

FastAPI + SQLite + JWT auth backend for StudyPal.

## Local Development

```bash
cd backend

# 1. Create venv
python -m venv .venv
# Windows: .venv\Scripts\activate
# Unix:    source .venv/bin/activate

# 2. Install
pip install -e ".[dev]"

# 3. Configure
cp .env.example .env
# Generate a real JWT_SECRET:
python -c "import secrets; print(secrets.token_urlsafe(32))"
# Paste into .env

# 4. Run migrations
alembic upgrade head

# 5. Start dev server
uvicorn app.main:app --reload
# Swagger UI: http://localhost:8000/docs
```

## Tests

```bash
pytest -v
```

Tests use in-memory SQLite via the `db_session` fixture (see `tests/conftest.py`).
No external services required; `JWT_SECRET` is auto-seeded inside conftest.

## API Surface

| Method | Path                          | Auth | Purpose                          |
| ------ | ----------------------------- | ---- | -------------------------------- |
| POST   | `/api/auth/register`          | —    | Create account, issue tokens     |
| POST   | `/api/auth/login`             | —    | Verify credentials, issue tokens |
| POST   | `/api/auth/refresh`           | —    | Rotate refresh, issue new pair   |
| POST   | `/api/auth/logout`            | ✓    | Revoke a refresh token           |
| GET    | `/api/me`                     | ✓    | Read current user's profile      |
| PATCH  | `/api/me`                     | ✓    | Update avatar_url                |
| GET    | `/api/analytics/stats`        | ✓    | 4 statistics cards               |
| GET    | `/api/analytics/trends`       | ✓    | Daily duration trend (week\|month) |
| GET    | `/api/analytics/calendar`     | ✓    | Last 84 days heatmap data        |
| GET    | `/api/analytics/achievements` | ✓    | Achievement list + unlock state  |
| POST   | `/api/chat/conversations`     | ✓    | Create a new AI conversation     |
| GET    | `/api/health`                 | —    | Liveness + DB probe (200/503)    |

Auth-required endpoints expect `Authorization: Bearer <access_token>`.

## Tech Stack

- FastAPI ≥ 0.110, uvicorn[standard]
- SQLAlchemy 2.x (sync), Alembic
- Pydantic 2 + pydantic-settings
- passlib[argon2] for password hashing
- python-jose[cryptography] for JWT (HS256)

## Token Strategy

- **Access token**: JWT (HS256), 15-minute TTL, stateless
- **Refresh token**: opaque random string (`secrets.token_urlsafe(64)`); only its SHA-256
  hash is stored. Server-side revocation supported via `revoked_at` column.
- Rotation: each successful `/api/auth/refresh` revokes the input refresh and issues a new pair.

## Deployment (Fly.io)

The backend ships as a single-machine Fly.io app with a 3GB persistent volume
mounted at `/data` holding the SQLite database file.

### First-time setup (run once on the developer machine)

```bash
cd backend

# 1. Install flyctl and log in.
# https://fly.io/docs/hands-on/install-flyctl/
flyctl auth login

# 2. Launch (no deploy) and create the persistent volume.
flyctl launch --no-deploy --name studypal-api --region hkg
flyctl volumes create studypal_data --size 3 --region hkg

# 3. Set runtime secrets.
flyctl secrets set \
  JWT_SECRET="$(python -c 'import secrets;print(secrets.token_urlsafe(48))')" \
  ALLOWED_ORIGINS="https://<your-username>.github.io" \
  DEEPSEEK_API_KEY="<your-deepseek-key-or-leave-blank>"

# 4. First deploy. release_command in fly.toml runs `alembic upgrade head` and
#    seeds the achievements table.
flyctl deploy

# 5. Verify.
curl https://studypal-api.fly.dev/api/health
# → {"status":"ok","db":"ok"}
```

### Continuous deployment

Pushes to `main` that touch `backend/**` trigger
`.github/workflows/deploy-backend.yml`, which runs `flyctl deploy --remote-only`.

Required GitHub repository secret:

| Name              | Value                                              |
| ----------------- | -------------------------------------------------- |
| `FLY_API_TOKEN`   | `flyctl auth token` output (machine-scoped token)  |

### Local container test

```bash
docker build -t studypal-api ./backend
docker run --rm -p 8080:8080 \
  -e JWT_SECRET=local-dev \
  -e ALLOWED_ORIGINS=http://localhost:5173 \
  -e DATABASE_URL=sqlite:////tmp/studypal.db \
  studypal-api
curl http://localhost:8080/api/health
```

### Rollback

```bash
# List releases and roll back to a previous image.
flyctl releases list
flyctl deploy --image <previous-image-ref>

# Or pause traffic entirely while you investigate:
flyctl scale count 0
```

## Out of Scope (this change)

Admin panel · OAuth · password reset · email verification · rate limiting · MFA ·
streak/level write paths · avatar upload to object storage.
