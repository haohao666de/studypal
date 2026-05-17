from __future__ import annotations

from datetime import datetime
from typing import List, Literal, Optional

from pydantic import BaseModel, ConfigDict, Field


class StatCard(BaseModel):
    id: str
    label: str
    value: Optional[float] = None
    unit: str
    trend: Optional[float] = None


class StatsResponse(BaseModel):
    cards: List[StatCard]


class TrendPoint(BaseModel):
    date: str
    duration_seconds: int


class TrendsResponse(BaseModel):
    range: Literal["week", "month"]
    points: List[TrendPoint]


class CalendarDay(BaseModel):
    date: str
    duration_seconds: int
    intensity: int = Field(ge=0, le=4)


class CalendarResponse(BaseModel):
    start_date: str
    end_date: str
    days: List[CalendarDay]


class AchievementProgress(BaseModel):
    current: int
    target: int


class AchievementItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    title: str
    description: str
    icon: str
    unlocked: bool
    unlocked_at: Optional[datetime] = None
    progress: AchievementProgress


class AchievementsResponse(BaseModel):
    items: List[AchievementItem]


class HealthResponse(BaseModel):
    status: Literal["ok", "degraded"]
    db: Literal["ok", "error"]
