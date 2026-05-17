# syntax=docker/dockerfile:1.7

FROM python:3.12-slim AS builder

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1 \
    PIP_DISABLE_PIP_VERSION_CHECK=1

WORKDIR /app

# Install build deps for argon2 / cryptography only in builder.
RUN apt-get update \
    && apt-get install -y --no-install-recommends build-essential \
    && rm -rf /var/lib/apt/lists/*

COPY pyproject.toml ./
RUN pip install --prefix=/install --no-cache-dir \
      "fastapi>=0.110,<1.0" \
      "uvicorn[standard]>=0.27" \
      "sqlalchemy>=2.0,<3.0" \
      "alembic>=1.13" \
      "pydantic>=2.6,<3.0" \
      "pydantic-settings>=2.2" \
      "email-validator>=2.1" \
      "passlib[argon2]>=1.7.4" \
      "python-jose[cryptography]>=3.3" \
      "python-multipart>=0.0.9" \
      "httpx>=0.27"


FROM python:3.12-slim AS runtime

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PATH="/install/bin:${PATH}" \
    PYTHONPATH="/app" \
    PORT=8080

WORKDIR /app

COPY --from=builder /install /usr/local
COPY app ./app
COPY alembic ./alembic
COPY alembic.ini ./alembic.ini
COPY docker-entrypoint.sh /usr/local/bin/docker-entrypoint.sh
RUN chmod +x /usr/local/bin/docker-entrypoint.sh

# Non-root user. The /data mount point ownership is fixed by entrypoint at boot.
RUN useradd --no-create-home --uid 10001 studypal \
    && mkdir -p /data \
    && chown -R studypal:studypal /app /data
USER studypal

EXPOSE 8080

ENTRYPOINT ["/usr/local/bin/docker-entrypoint.sh"]
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8080"]
