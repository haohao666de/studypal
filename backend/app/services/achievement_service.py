"""Achievement evaluation & listing.

Strategy: persist only "unlocked" facts in `user_achievements`. Evaluate against
current metrics on every read; cache the unlock fact (not the rules) so that
threshold changes recompute progress correctly while preserving the unlock
timestamp.
"""
from __future__ import annotations

from datetime import datetime, timezone
from typing import Dict, List

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import Achievement, UserAchievement
from app.schemas.analytics import (
    AchievementItem,
    AchievementProgress,
    AchievementsResponse,
)
from app.services import analytics_service

# Maps achievement.metric → callable(db, user_id) → int current value
_METRIC_FNS = {
    "total_sessions": analytics_service.total_sessions,
    "streak_days": analytics_service.compute_streak_days,
    "total_hours": analytics_service.total_hours,
}


def _utcnow_naive() -> datetime:
    return datetime.now(timezone.utc).replace(tzinfo=None)


def evaluate(db: Session, user_id: int) -> int:
    """Insert unlock rows for newly satisfied achievements. Returns count inserted."""
    achievements: List[Achievement] = list(db.scalars(select(Achievement)))
    if not achievements:
        return 0

    already = set(
        db.scalars(
            select(UserAchievement.achievement_id).where(UserAchievement.user_id == user_id)
        ).all()
    )

    metric_cache: Dict[str, int] = {}

    def metric_value(name: str) -> int:
        if name not in metric_cache:
            fn = _METRIC_FNS.get(name)
            metric_cache[name] = int(fn(db, user_id)) if fn else 0
        return metric_cache[name]

    inserted = 0
    now = _utcnow_naive()
    for ach in achievements:
        if ach.id in already:
            continue
        current = metric_value(ach.metric)
        if current >= ach.threshold:
            db.add(
                UserAchievement(
                    user_id=user_id,
                    achievement_id=ach.id,
                    unlocked_at=now,
                )
            )
            inserted += 1
    if inserted:
        db.commit()
    return inserted


def list_achievements(db: Session, user_id: int) -> AchievementsResponse:
    """Return all achievements with per-user unlock state and progress."""
    # Run evaluation first so newly satisfied items appear unlocked in this response.
    evaluate(db, user_id)

    achievements: List[Achievement] = list(
        db.scalars(select(Achievement).order_by(Achievement.display_order.asc(), Achievement.id))
    )

    unlocked_map: Dict[str, datetime] = {
        ua.achievement_id: ua.unlocked_at
        for ua in db.scalars(
            select(UserAchievement).where(UserAchievement.user_id == user_id)
        )
    }

    metric_cache: Dict[str, int] = {}

    def metric_value(name: str) -> int:
        if name not in metric_cache:
            fn = _METRIC_FNS.get(name)
            metric_cache[name] = int(fn(db, user_id)) if fn else 0
        return metric_cache[name]

    items: List[AchievementItem] = []
    for ach in achievements:
        cur = metric_value(ach.metric)
        unlocked = ach.id in unlocked_map
        items.append(
            AchievementItem(
                id=ach.id,
                title=ach.title,
                description=ach.description,
                icon=ach.icon,
                unlocked=unlocked,
                unlocked_at=unlocked_map.get(ach.id),
                progress=AchievementProgress(
                    current=min(cur, ach.threshold),
                    target=ach.threshold,
                ),
            )
        )
    return AchievementsResponse(items=items)
