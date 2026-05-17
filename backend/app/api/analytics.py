from __future__ import annotations

from typing import Literal

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import User
from app.schemas.analytics import (
    AchievementsResponse,
    CalendarResponse,
    StatsResponse,
    TrendsResponse,
)
from app.security import get_current_user
from app.services import achievement_service, analytics_service

router = APIRouter(prefix="/api/analytics", tags=["analytics"])


@router.get("/stats", response_model=StatsResponse)
def get_stats(
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> StatsResponse:
    return analytics_service.get_stats(db, user.id)


@router.get("/trends", response_model=TrendsResponse)
def get_trends(
    range: Literal["week", "month"] = "week",
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> TrendsResponse:
    return analytics_service.get_trends(db, user.id, range)


@router.get("/calendar", response_model=CalendarResponse)
def get_calendar(
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> CalendarResponse:
    return analytics_service.get_calendar(db, user.id)


@router.get("/achievements", response_model=AchievementsResponse)
def get_achievements(
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> AchievementsResponse:
    return achievement_service.list_achievements(db, user.id)
