"""Analytics aggregation service.

Reads `study_sessions` and returns shapes consumed by the Dashboard API.
All queries are scoped by `user_id`; callers SHALL pass the authenticated user's id.
"""
from __future__ import annotations

from datetime import date, datetime, timedelta, timezone
from typing import Dict, List, Literal, Optional

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models import StudySession, UserAchievement
from app.schemas.analytics import (
    CalendarDay,
    CalendarResponse,
    StatCard,
    StatsResponse,
    TrendPoint,
    TrendsResponse,
)

# Intensity thresholds for the calendar heatmap. Boundaries are inclusive of upper.
#   0  → 0 seconds
#   1  → (0, 15 * 60]
#   2  → (15 * 60, 60 * 60]
#   3  → (60 * 60, 3 * 60 * 60]
#   4  → > 3 * 60 * 60
INTENSITY_BUCKETS = [15 * 60, 60 * 60, 3 * 60 * 60]


def _utc_today() -> date:
    return datetime.now(timezone.utc).date()


def _date_str(d: date) -> str:
    return d.isoformat()


def record_session(
    db: Session,
    user_id: int,
    duration_seconds: int,
    topic: Optional[str] = None,
    source: str = "ai_chat",
) -> int:
    """Insert a new study session row. Returns the new id.

    Raises ValueError on invalid duration. Caller is responsible for committing.
    """
    if duration_seconds < 0:
        raise ValueError("duration_seconds must be >= 0")
    row = StudySession(
        user_id=user_id,
        duration_seconds=duration_seconds,
        topic=topic,
        source=source,
    )
    db.add(row)
    db.commit()
    db.refresh(row)
    return row.id


def _intensity(duration_seconds: int) -> int:
    if duration_seconds <= 0:
        return 0
    for i, upper in enumerate(INTENSITY_BUCKETS, start=1):
        if duration_seconds <= upper:
            return i
    return 4


def _sum_by_date(
    db: Session, user_id: int, start: date, end_inclusive: date
) -> Dict[date, int]:
    """Aggregate duration_seconds per date for [start, end_inclusive]."""
    start_dt = datetime.combine(start, datetime.min.time())
    end_dt = datetime.combine(end_inclusive + timedelta(days=1), datetime.min.time())
    day_expr = func.date(StudySession.created_at).label("day")
    stmt = (
        select(day_expr, func.coalesce(func.sum(StudySession.duration_seconds), 0))
        .where(
            StudySession.user_id == user_id,
            StudySession.created_at >= start_dt,
            StudySession.created_at < end_dt,
        )
        .group_by(day_expr)
    )
    result: Dict[date, int] = {}
    for day_str, total in db.execute(stmt):
        # SQLite's date() returns ISO 'YYYY-MM-DD' as text.
        if isinstance(day_str, str):
            d = date.fromisoformat(day_str)
        else:
            d = day_str  # assume already date
        result[d] = int(total or 0)
    return result


def get_calendar(db: Session, user_id: int, today: Optional[date] = None) -> CalendarResponse:
    today = today or _utc_today()
    start = today - timedelta(days=83)
    per_day = _sum_by_date(db, user_id, start, today)

    days: List[CalendarDay] = []
    for offset in range(84):
        d = start + timedelta(days=offset)
        dur = per_day.get(d, 0)
        days.append(CalendarDay(date=_date_str(d), duration_seconds=dur, intensity=_intensity(dur)))

    return CalendarResponse(start_date=_date_str(start), end_date=_date_str(today), days=days)


def _trend_window_days(range_value: str) -> int:
    if range_value == "week":
        return 7
    if range_value == "month":
        return 30
    raise ValueError("range must be 'week' or 'month'")


def get_trends(
    db: Session, user_id: int, range_value: Literal["week", "month"], today: Optional[date] = None
) -> TrendsResponse:
    n = _trend_window_days(range_value)
    today = today or _utc_today()
    start = today - timedelta(days=n - 1)
    per_day = _sum_by_date(db, user_id, start, today)
    points = [
        TrendPoint(
            date=_date_str(start + timedelta(days=offset)),
            duration_seconds=per_day.get(start + timedelta(days=offset), 0),
        )
        for offset in range(n)
    ]
    return TrendsResponse(range=range_value, points=points)


def compute_streak_days(db: Session, user_id: int, today: Optional[date] = None) -> int:
    """Consecutive days with at least one session, anchored at today or yesterday.

    If today has a session: count today + each preceding consecutive day.
    If today has no session but yesterday does: streak ends at yesterday.
    If neither today nor yesterday: streak is 0.
    """
    today = today or _utc_today()
    # Pull distinct active dates within the last ~400 days to bound the scan.
    horizon = today - timedelta(days=400)
    day_expr = func.date(StudySession.created_at).label("day")
    stmt = (
        select(day_expr)
        .where(
            StudySession.user_id == user_id,
            StudySession.created_at >= datetime.combine(horizon, datetime.min.time()),
            StudySession.duration_seconds > 0,
        )
        .group_by(day_expr)
    )
    active_dates = set()
    for row in db.execute(stmt):
        v = row[0]
        if isinstance(v, str):
            active_dates.add(date.fromisoformat(v))
        else:
            active_dates.add(v)

    if today in active_dates:
        anchor = today
    elif (today - timedelta(days=1)) in active_dates:
        anchor = today - timedelta(days=1)
    else:
        return 0

    streak = 0
    cursor = anchor
    while cursor in active_dates:
        streak += 1
        cursor -= timedelta(days=1)
    return streak


def _sum_seconds(
    db: Session, user_id: int, start: Optional[date] = None, end_exclusive: Optional[date] = None
) -> int:
    stmt = select(func.coalesce(func.sum(StudySession.duration_seconds), 0)).where(
        StudySession.user_id == user_id
    )
    if start is not None:
        stmt = stmt.where(StudySession.created_at >= datetime.combine(start, datetime.min.time()))
    if end_exclusive is not None:
        stmt = stmt.where(
            StudySession.created_at < datetime.combine(end_exclusive, datetime.min.time())
        )
    return int(db.scalar(stmt) or 0)


def _count_sessions(
    db: Session, user_id: int, start: Optional[date] = None, end_exclusive: Optional[date] = None
) -> int:
    stmt = select(func.count(StudySession.id)).where(StudySession.user_id == user_id)
    if start is not None:
        stmt = stmt.where(StudySession.created_at >= datetime.combine(start, datetime.min.time()))
    if end_exclusive is not None:
        stmt = stmt.where(
            StudySession.created_at < datetime.combine(end_exclusive, datetime.min.time())
        )
    return int(db.scalar(stmt) or 0)


def total_sessions(db: Session, user_id: int) -> int:
    return _count_sessions(db, user_id)


def total_hours(db: Session, user_id: int) -> int:
    return _sum_seconds(db, user_id) // 3600


def get_stats(
    db: Session, user_id: int, today: Optional[date] = None
) -> StatsResponse:
    today = today or _utc_today()
    week_start = today - timedelta(days=6)
    prev_week_start = today - timedelta(days=13)

    # cumulative
    total_secs = _sum_seconds(db, user_id)
    cum_hours = round(total_secs / 3600, 1)
    hours_this_week = round(
        _sum_seconds(db, user_id, start=week_start, end_exclusive=today + timedelta(days=1)) / 3600,
        1,
    )

    streak = compute_streak_days(db, user_id, today)

    sessions_week = _count_sessions(
        db, user_id, start=week_start, end_exclusive=today + timedelta(days=1)
    )
    sessions_prev_week = _count_sessions(
        db, user_id, start=prev_week_start, end_exclusive=week_start
    )

    # Unlocked achievements: count + delta vs 7 days ago.
    unlocked_total = int(
        db.scalar(
            select(func.count())
            .select_from(UserAchievement)
            .where(UserAchievement.user_id == user_id)
        )
        or 0
    )
    unlocked_recent = int(
        db.scalar(
            select(func.count())
            .select_from(UserAchievement)
            .where(
                UserAchievement.user_id == user_id,
                UserAchievement.unlocked_at
                >= datetime.combine(week_start, datetime.min.time()),
            )
        )
        or 0
    )

    has_any_data = total_secs > 0 or unlocked_total > 0

    def _trend(value: float) -> Optional[float]:
        return value if has_any_data else None

    cards = [
        StatCard(
            id="total_hours",
            label="累计学习",
            value=cum_hours,
            unit="h",
            trend=_trend(hours_this_week),
        ),
        StatCard(
            id="streak_days",
            label="连续天数",
            value=float(streak),
            unit="天",
            trend=None,
        ),
        StatCard(
            id="sessions_week",
            label="本周会话",
            value=float(sessions_week),
            unit="次",
            trend=_trend(float(sessions_week - sessions_prev_week)),
        ),
        StatCard(
            id="unlocked_achievements",
            label="成就解锁",
            value=float(unlocked_total),
            unit="个",
            trend=_trend(float(unlocked_recent)),
        ),
    ]
    return StatsResponse(cards=cards)
