#!/bin/sh
set -e

# Run schema migrations + idempotent seed before starting the server.
# Failure here returns non-zero so Fly.io keeps the previous version live.
alembic upgrade head
python -m app.seeds.achievements

exec "$@"
