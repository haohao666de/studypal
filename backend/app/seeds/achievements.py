"""Idempotent seed for the `achievements` reference table.

Run via: `python -m app.seeds.achievements`.
Safe to run multiple times; existing rows are not overwritten.
"""
from __future__ import annotations

from typing import List, Tuple

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import SessionLocal
from app.models import Achievement

# (id, title, description, icon, metric, threshold, display_order)
ACHIEVEMENTS_SEED: List[Tuple[str, str, str, str, str, int, int]] = [
    (
        "first_steps",
        "初次学习",
        "完成 1 次 AI 学习会话",
        "sparkles",
        "total_sessions",
        1,
        10,
    ),
    (
        "streak_7",
        "七日连续",
        "连续学习 7 天",
        "flame",
        "streak_days",
        7,
        20,
    ),
    (
        "hours_10",
        "十小时俱乐部",
        "累计学习满 10 小时",
        "clock",
        "total_hours",
        10,
        30,
    ),
    (
        "hours_50",
        "五十小时大师",
        "累计学习满 50 小时",
        "trophy",
        "total_hours",
        50,
        40,
    ),
    (
        "sessions_100",
        "百场会话",
        "累计 100 次 AI 学习会话",
        "target",
        "total_sessions",
        100,
        50,
    ),
]


def seed(db: Session) -> int:
    """Insert any missing rows. Returns the number of rows inserted."""
    existing_ids = set(db.scalars(select(Achievement.id)).all())
    inserted = 0
    for row in ACHIEVEMENTS_SEED:
        ach_id = row[0]
        if ach_id in existing_ids:
            continue
        db.add(
            Achievement(
                id=row[0],
                title=row[1],
                description=row[2],
                icon=row[3],
                metric=row[4],
                threshold=row[5],
                display_order=row[6],
            )
        )
        inserted += 1
    db.commit()
    return inserted


def main() -> None:
    db = SessionLocal()
    try:
        n = seed(db)
        print(f"achievements seed: inserted {n} new rows")
    finally:
        db.close()


if __name__ == "__main__":
    main()
