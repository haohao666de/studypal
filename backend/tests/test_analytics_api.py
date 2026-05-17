"""Integration tests for /api/analytics/* endpoints + /api/health."""
from __future__ import annotations

from datetime import datetime, timedelta, timezone

import pytest

from app.api import health as health_api
from app.models import StudySession, User
from app.seeds.achievements import seed as seed_achievements


def _seed_user(db_session, email: str) -> User:
    u = User(email=email, password_hash="$argon2id$x")
    db_session.add(u)
    db_session.commit()
    db_session.refresh(u)
    return u


def _add_session(db_session, user_id: int, when: datetime, duration_seconds: int) -> None:
    s = StudySession(user_id=user_id, duration_seconds=duration_seconds, source="test")
    db_session.add(s)
    db_session.flush()
    s.created_at = when
    db_session.commit()


# --- health ---

def test_health_ok(client):
    r = client.get("/api/health")
    assert r.status_code == 200
    body = r.json()
    assert body == {"status": "ok", "db": "ok"}


def test_health_no_auth_required(client):
    # Health must never 401 even without Authorization header.
    r = client.get("/api/health")
    assert r.status_code != 401


def test_health_db_error(client, monkeypatch):
    monkeypatch.setattr(health_api, "_check_db_sync", lambda: False)
    r = client.get("/api/health")
    assert r.status_code == 503
    assert r.json() == {"status": "degraded", "db": "error"}


def test_health_db_timeout(client, monkeypatch):
    monkeypatch.setattr(health_api, "DB_CHECK_TIMEOUT_SECONDS", 0.01)

    def _slow():
        import time
        time.sleep(0.5)
        return True

    monkeypatch.setattr(health_api, "_check_db_sync", _slow)
    r = client.get("/api/health")
    assert r.status_code == 503


# --- analytics auth ---

def test_stats_requires_auth(client):
    r = client.get("/api/analytics/stats")
    assert r.status_code == 401
    assert r.headers.get("www-authenticate", "").lower().startswith("bearer")


def test_calendar_requires_auth(client):
    r = client.get("/api/analytics/calendar")
    assert r.status_code == 401


def test_achievements_requires_auth(client):
    r = client.get("/api/analytics/achievements")
    assert r.status_code == 401


def test_trends_requires_auth(client):
    r = client.get("/api/analytics/trends")
    assert r.status_code == 401


# --- analytics happy paths ---

def test_stats_empty_user(client, auth_headers):
    r = client.get("/api/analytics/stats", headers=auth_headers)
    assert r.status_code == 200
    body = r.json()
    ids = {c["id"] for c in body["cards"]}
    assert ids == {"total_hours", "streak_days", "sessions_week", "unlocked_achievements"}


def test_trends_default_week(client, auth_headers):
    r = client.get("/api/analytics/trends", headers=auth_headers)
    assert r.status_code == 200
    body = r.json()
    assert body["range"] == "week"
    assert len(body["points"]) == 7


def test_trends_month(client, auth_headers):
    r = client.get("/api/analytics/trends?range=month", headers=auth_headers)
    assert r.status_code == 200
    body = r.json()
    assert body["range"] == "month"
    assert len(body["points"]) == 30


def test_trends_invalid_range(client, auth_headers):
    r = client.get("/api/analytics/trends?range=year", headers=auth_headers)
    assert r.status_code == 422


def test_calendar_84_days(client, auth_headers):
    r = client.get("/api/analytics/calendar", headers=auth_headers)
    assert r.status_code == 200
    body = r.json()
    assert len(body["days"]) == 84


def test_achievements_empty_seed(client, auth_headers):
    r = client.get("/api/analytics/achievements", headers=auth_headers)
    assert r.status_code == 200
    assert r.json() == {"items": []}


def test_achievements_unlock_first_steps(client, auth_headers, db_session, registered):
    seed_achievements(db_session)
    user = db_session.query(User).filter_by(email=registered["email"]).one()
    _add_session(
        db_session, user.id, datetime.now(timezone.utc).replace(tzinfo=None), 600
    )
    r = client.get("/api/analytics/achievements", headers=auth_headers)
    assert r.status_code == 200
    by_id = {item["id"]: item for item in r.json()["items"]}
    assert by_id["first_steps"]["unlocked"] is True
    assert by_id["first_steps"]["unlocked_at"] is not None


def test_cross_user_isolation_via_api(client, auth_headers, db_session, registered):
    # `registered` user has no sessions. Create another user with data.
    other = _seed_user(db_session, "stranger@example.com")
    _add_session(
        db_session, other.id, datetime.now(timezone.utc).replace(tzinfo=None), 7200
    )

    r = client.get("/api/analytics/stats", headers=auth_headers)
    assert r.status_code == 200
    by_id = {c["id"]: c for c in r.json()["cards"]}
    assert by_id["total_hours"]["value"] == 0

    r2 = client.get("/api/analytics/calendar", headers=auth_headers)
    days = r2.json()["days"]
    assert all(d["duration_seconds"] == 0 for d in days)


def test_query_user_id_ignored(client, auth_headers, db_session, registered):
    # Even if attacker passes ?user_id=99, the endpoint must use the JWT subject.
    other = _seed_user(db_session, "spy@example.com")
    _add_session(
        db_session, other.id, datetime.now(timezone.utc).replace(tzinfo=None), 3600
    )
    r = client.get(f"/api/analytics/stats?user_id={other.id}", headers=auth_headers)
    assert r.status_code == 200
    by_id = {c["id"]: c for c in r.json()["cards"]}
    assert by_id["total_hours"]["value"] == 0
