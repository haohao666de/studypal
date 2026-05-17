"""Unit tests for analytics + achievement services. Uses in-memory DB from conftest."""
from __future__ import annotations

from datetime import date, datetime, timedelta, timezone

import pytest
from sqlalchemy.exc import IntegrityError

from app.models import StudySession, User
from app.seeds.achievements import seed as seed_achievements
from app.services import achievement_service, analytics_service


def _utcnow_naive() -> datetime:
    return datetime.now(timezone.utc).replace(tzinfo=None)


@pytest.fixture
def user(db_session) -> User:
    u = User(email="t@example.com", password_hash="$argon2id$x")
    db_session.add(u)
    db_session.commit()
    db_session.refresh(u)
    return u


@pytest.fixture
def other_user(db_session) -> User:
    u = User(email="other@example.com", password_hash="$argon2id$y")
    db_session.add(u)
    db_session.commit()
    db_session.refresh(u)
    return u


def _add_session(db_session, user_id: int, when: datetime, duration_seconds: int) -> None:
    s = StudySession(user_id=user_id, duration_seconds=duration_seconds, source="test")
    db_session.add(s)
    db_session.flush()
    # Override created_at after default fill; commit explicit value.
    s.created_at = when
    db_session.commit()


def test_record_session_happy(db_session, user):
    new_id = analytics_service.record_session(
        db_session, user.id, duration_seconds=600, topic="React"
    )
    assert new_id > 0
    s = db_session.get(StudySession, new_id)
    assert s.user_id == user.id
    assert s.duration_seconds == 600
    assert s.topic == "React"


def test_record_session_negative_duration(db_session, user):
    with pytest.raises(ValueError):
        analytics_service.record_session(db_session, user.id, duration_seconds=-1)
    assert db_session.query(StudySession).count() == 0


def test_record_session_unknown_user(db_session):
    with pytest.raises(IntegrityError):
        analytics_service.record_session(db_session, user_id=9999, duration_seconds=10)


def test_get_stats_empty(db_session, user):
    resp = analytics_service.get_stats(db_session, user.id)
    by_id = {c.id: c for c in resp.cards}
    assert set(by_id) == {
        "total_hours",
        "streak_days",
        "sessions_week",
        "unlocked_achievements",
    }
    assert by_id["total_hours"].value == 0
    assert by_id["streak_days"].value == 0
    # No data → trends are None.
    assert by_id["total_hours"].trend is None
    assert by_id["sessions_week"].trend is None


def test_get_stats_with_data(db_session, user):
    today = analytics_service._utc_today()
    # 3 sessions this week, 5 sessions previous week
    for offset in range(3):
        _add_session(
            db_session,
            user.id,
            datetime.combine(today - timedelta(days=offset), datetime.min.time()),
            3600,
        )
    for offset in range(7, 12):
        _add_session(
            db_session,
            user.id,
            datetime.combine(today - timedelta(days=offset), datetime.min.time()),
            1800,
        )
    resp = analytics_service.get_stats(db_session, user.id, today=today)
    by_id = {c.id: c for c in resp.cards}
    assert by_id["sessions_week"].value == 3
    assert by_id["sessions_week"].trend == 3 - 5
    # 3 * 1h this week + 5 * 0.5h prior week = 5.5h total
    assert by_id["total_hours"].value == 5.5


def test_streak_continuous_today(db_session, user):
    today = analytics_service._utc_today()
    for offset in range(5):
        _add_session(
            db_session,
            user.id,
            datetime.combine(today - timedelta(days=offset), datetime.min.time()) + timedelta(hours=12),
            600,
        )
    assert analytics_service.compute_streak_days(db_session, user.id, today=today) == 5


def test_streak_no_today_yesterday_ok(db_session, user):
    today = analytics_service._utc_today()
    # Skip today; have yesterday and day-before
    _add_session(
        db_session,
        user.id,
        datetime.combine(today - timedelta(days=1), datetime.min.time()),
        600,
    )
    _add_session(
        db_session,
        user.id,
        datetime.combine(today - timedelta(days=2), datetime.min.time()),
        600,
    )
    assert analytics_service.compute_streak_days(db_session, user.id, today=today) == 2


def test_streak_gap_breaks(db_session, user):
    today = analytics_service._utc_today()
    # Today, yesterday, then skip day, then another
    for offset in [0, 1, 3]:
        _add_session(
            db_session,
            user.id,
            datetime.combine(today - timedelta(days=offset), datetime.min.time()),
            600,
        )
    assert analytics_service.compute_streak_days(db_session, user.id, today=today) == 2


def test_streak_old_only(db_session, user):
    today = analytics_service._utc_today()
    _add_session(
        db_session,
        user.id,
        datetime.combine(today - timedelta(days=10), datetime.min.time()),
        600,
    )
    assert analytics_service.compute_streak_days(db_session, user.id, today=today) == 0


def test_get_trends_week_fills_missing(db_session, user):
    today = analytics_service._utc_today()
    _add_session(
        db_session,
        user.id,
        datetime.combine(today, datetime.min.time()) + timedelta(hours=10),
        3600,
    )
    resp = analytics_service.get_trends(db_session, user.id, "week", today=today)
    assert resp.range == "week"
    assert len(resp.points) == 7
    assert resp.points[-1].date == today.isoformat()
    assert resp.points[-1].duration_seconds == 3600
    assert all(p.duration_seconds == 0 for p in resp.points[:-1])


def test_get_trends_month_30_points(db_session, user):
    resp = analytics_service.get_trends(db_session, user.id, "month")
    assert len(resp.points) == 30


def test_get_trends_invalid_range(db_session, user):
    with pytest.raises(ValueError):
        analytics_service.get_trends(db_session, user.id, "year")  # type: ignore[arg-type]


def test_calendar_84_days_empty(db_session, user):
    resp = analytics_service.get_calendar(db_session, user.id)
    assert len(resp.days) == 84
    assert all(d.duration_seconds == 0 and d.intensity == 0 for d in resp.days)


def test_calendar_intensity_buckets(db_session, user):
    today = analytics_service._utc_today()
    cases = [
        (0, 0),       # 0s
        (1, 1),       # 1s
        (15 * 60, 1), # 15min
        (15 * 60 + 1, 2),
        (60 * 60, 2),
        (60 * 60 + 1, 3),
        (3 * 60 * 60, 3),
        (3 * 60 * 60 + 1, 4),
        (10 * 60 * 60, 4),
    ]
    for offset, (secs, expected) in enumerate(cases):
        if secs == 0:
            continue
        _add_session(
            db_session,
            user.id,
            datetime.combine(today - timedelta(days=offset), datetime.min.time()),
            secs,
        )
    resp = analytics_service.get_calendar(db_session, user.id, today=today)
    by_date = {d.date: d for d in resp.days}
    for offset, (secs, expected) in enumerate(cases):
        if secs == 0:
            continue
        d = (today - timedelta(days=offset)).isoformat()
        assert by_date[d].intensity == expected, (offset, secs)


def test_cross_user_isolation(db_session, user, other_user):
    today = analytics_service._utc_today()
    _add_session(db_session, other_user.id, datetime.combine(today, datetime.min.time()), 7200)
    # `user` has nothing
    stats = analytics_service.get_stats(db_session, user.id, today=today)
    by_id = {c.id: c for c in stats.cards}
    assert by_id["total_hours"].value == 0
    cal = analytics_service.get_calendar(db_session, user.id, today=today)
    assert all(d.duration_seconds == 0 for d in cal.days)


# --- achievements ---

def test_evaluate_unlocks_first_steps(db_session, user):
    seed_achievements(db_session)
    today = analytics_service._utc_today()
    _add_session(db_session, user.id, datetime.combine(today, datetime.min.time()), 600)
    inserted = achievement_service.evaluate(db_session, user.id)
    assert inserted >= 1
    resp = achievement_service.list_achievements(db_session, user.id)
    by_id = {item.id: item for item in resp.items}
    assert by_id["first_steps"].unlocked is True
    assert by_id["first_steps"].unlocked_at is not None


def test_evaluate_idempotent(db_session, user):
    seed_achievements(db_session)
    today = analytics_service._utc_today()
    _add_session(db_session, user.id, datetime.combine(today, datetime.min.time()), 600)
    achievement_service.evaluate(db_session, user.id)
    n_after_first = (
        db_session.query(achievement_service.UserAchievement)
        .filter_by(user_id=user.id)
        .count()
    )
    achievement_service.evaluate(db_session, user.id)
    n_after_second = (
        db_session.query(achievement_service.UserAchievement)
        .filter_by(user_id=user.id)
        .count()
    )
    assert n_after_first == n_after_second


def test_list_achievements_progress_for_unmet(db_session, user):
    seed_achievements(db_session)
    today = analytics_service._utc_today()
    # 3 sessions; streak_7 (target 7) should NOT unlock.
    for offset in range(3):
        _add_session(
            db_session,
            user.id,
            datetime.combine(today - timedelta(days=offset), datetime.min.time()),
            600,
        )
    resp = achievement_service.list_achievements(db_session, user.id)
    by_id = {item.id: item for item in resp.items}
    assert by_id["streak_7"].unlocked is False
    assert by_id["streak_7"].progress.current == 3
    assert by_id["streak_7"].progress.target == 7


def test_list_achievements_empty_seed(db_session, user):
    # No seed -> empty list, no error.
    resp = achievement_service.list_achievements(db_session, user.id)
    assert resp.items == []


def test_seed_is_idempotent(db_session):
    n1 = seed_achievements(db_session)
    n2 = seed_achievements(db_session)
    assert n1 > 0
    assert n2 == 0
