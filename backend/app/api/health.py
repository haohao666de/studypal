"""Liveness + DB connectivity probe used by Fly.io health checks."""
from __future__ import annotations

import asyncio

from fastapi import APIRouter, Response
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError

from app.database import SessionLocal
from app.schemas.analytics import HealthResponse

router = APIRouter(prefix="/api", tags=["health"])

DB_CHECK_TIMEOUT_SECONDS = 2.0


def _check_db_sync() -> bool:
    """Runs SELECT 1; returns True on success. Module-level seam for tests."""
    db = SessionLocal()
    try:
        db.execute(text("SELECT 1"))
        return True
    except SQLAlchemyError:
        return False
    finally:
        db.close()


@router.get("/health", response_model=HealthResponse)
async def health(response: Response) -> HealthResponse:
    try:
        ok = await asyncio.wait_for(
            asyncio.to_thread(_check_db_sync), timeout=DB_CHECK_TIMEOUT_SECONDS
        )
    except asyncio.TimeoutError:
        ok = False
    if not ok:
        response.status_code = 503
        return HealthResponse(status="degraded", db="error")
    return HealthResponse(status="ok", db="ok")
