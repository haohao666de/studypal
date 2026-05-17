"""Covers all 9 scenarios of specs/user-profile/spec.md."""
from __future__ import annotations

from sqlalchemy import select

from app.models import User


# ─── Requirement: 读取当前 Profile ─────────────────────────────────────

def test_get_me_authenticated(client, registered, auth_headers):
    r = client.get("/api/me", headers=auth_headers)
    assert r.status_code == 200
    body = r.json()
    for key in ("id", "email", "avatar_url", "streak_days", "level", "created_at"):
        assert key in body
    assert body["email"] == registered["email"]
    assert "password" not in body and "password_hash" not in body


def test_get_me_unauthenticated_returns_401(client):
    r = client.get("/api/me")
    assert r.status_code == 401


# ─── Requirement: 更新头像 ─────────────────────────────────────────────

def test_patch_avatar_success(client, auth_headers, db_session, registered):
    r = client.patch(
        "/api/me",
        headers=auth_headers,
        json={"avatar_url": "https://example.com/a.png"},
    )
    assert r.status_code == 200
    assert r.json()["avatar_url"].startswith("https://example.com/a.png")
    user = db_session.scalar(select(User).where(User.email == registered["email"]))
    assert user.avatar_url and user.avatar_url.startswith("https://example.com/a.png")


def test_patch_avatar_clear(client, auth_headers):
    client.patch(
        "/api/me",
        headers=auth_headers,
        json={"avatar_url": "https://example.com/a.png"},
    )
    r = client.patch("/api/me", headers=auth_headers, json={"avatar_url": None})
    assert r.status_code == 200
    assert r.json()["avatar_url"] is None


def test_patch_avatar_invalid_url_returns_422(client, auth_headers):
    r = client.patch(
        "/api/me",
        headers=auth_headers,
        json={"avatar_url": "not a url"},
    )
    assert r.status_code == 422


def test_patch_with_restricted_fields_returns_422(client, auth_headers, db_session, registered):
    for restricted in [
        {"email": "new@example.com"},
        {"level": 99},
        {"streak_days": 50},
        {"password": "newpass123"},
    ]:
        r = client.patch("/api/me", headers=auth_headers, json=restricted)
        assert r.status_code == 422, f"expected 422 for body {restricted}, got {r.status_code}"

    # DB should be untouched.
    user = db_session.scalar(select(User).where(User.email == registered["email"]))
    assert user.email == registered["email"]
    assert user.level == 1
    assert user.streak_days == 0


def test_patch_unauthenticated_returns_401(client):
    r = client.patch("/api/me", json={"avatar_url": "https://example.com/a.png"})
    assert r.status_code == 401


# ─── Requirement: Profile 字段默认值 ───────────────────────────────────

def test_new_user_has_default_values(client, registered, auth_headers):
    r = client.get("/api/me", headers=auth_headers)
    body = r.json()
    assert body["streak_days"] == 0
    assert body["level"] == 1
    assert body["avatar_url"] is None


def test_streak_and_level_are_read_only(client, auth_headers, db_session, registered):
    # No API path accepts streak_days or level as writable per the schema (extra="forbid").
    for body in [{"streak_days": 99}, {"level": 99}]:
        r = client.patch("/api/me", headers=auth_headers, json=body)
        assert r.status_code == 422

    user = db_session.scalar(select(User).where(User.email == registered["email"]))
    assert user.streak_days == 0
    assert user.level == 1
