"""Covers all 19 scenarios of specs/user-auth/spec.md."""
from __future__ import annotations

from datetime import datetime, timedelta, timezone

from sqlalchemy import select

from app.models import RefreshToken, User
from app.security import hash_refresh_token


# ─── Requirement: 用户注册 ─────────────────────────────────────────────

def test_register_success(client, db_session):
    r = client.post(
        "/api/auth/register",
        json={"email": "alice@example.com", "password": "strongpass1"},
    )
    assert r.status_code == 201
    body = r.json()
    assert body["access_token"]
    assert body["refresh_token"]
    assert body["token_type"] == "bearer"
    assert isinstance(body["expires_in"], int) and body["expires_in"] > 0

    user = db_session.scalar(select(User).where(User.email == "alice@example.com"))
    assert user is not None
    assert user.password_hash != "strongpass1"


def test_register_duplicate_email_returns_409(client):
    payload = {"email": "alice@example.com", "password": "strongpass1"}
    assert client.post("/api/auth/register", json=payload).status_code == 201
    r = client.post("/api/auth/register", json=payload)
    assert r.status_code == 409


def test_register_invalid_email_returns_422(client):
    r = client.post(
        "/api/auth/register",
        json={"email": "not-an-email", "password": "strongpass1"},
    )
    assert r.status_code == 422


def test_register_short_password_returns_422(client):
    r = client.post(
        "/api/auth/register",
        json={"email": "bob@example.com", "password": "short"},
    )
    assert r.status_code == 422


# ─── Requirement: 用户登录 ─────────────────────────────────────────────

def test_login_success(client, registered):
    r = client.post(
        "/api/auth/login",
        json={"email": registered["email"], "password": registered["password"]},
    )
    assert r.status_code == 200
    body = r.json()
    assert body["access_token"]
    assert body["refresh_token"]


def test_login_wrong_password_returns_401(client, registered):
    r = client.post(
        "/api/auth/login",
        json={"email": registered["email"], "password": "wrong-password"},
    )
    assert r.status_code == 401


def test_login_unknown_email_returns_same_detail(client, registered):
    wrong_pw = client.post(
        "/api/auth/login",
        json={"email": registered["email"], "password": "wrong-password"},
    )
    unknown_email = client.post(
        "/api/auth/login",
        json={"email": "ghost@example.com", "password": "any-password"},
    )
    assert wrong_pw.status_code == 401
    assert unknown_email.status_code == 401
    assert wrong_pw.json()["detail"] == unknown_email.json()["detail"]


# ─── Requirement: Access Token 鉴权 ────────────────────────────────────

def test_protected_endpoint_with_valid_token(client, auth_headers):
    r = client.get("/api/me", headers=auth_headers)
    assert r.status_code == 200


def test_protected_endpoint_missing_header_returns_401(client):
    r = client.get("/api/me")
    assert r.status_code == 401
    assert "bearer" in r.headers.get("www-authenticate", "").lower()


def test_protected_endpoint_expired_token(client, registered, monkeypatch):
    from app.config import settings as live_settings

    # Issue a token that expires immediately.
    monkeypatch.setattr(live_settings, "access_token_ttl_minutes", -1)

    from app.security import create_access_token

    expired_token, _ = create_access_token(1)
    r = client.get("/api/me", headers={"Authorization": f"Bearer {expired_token}"})
    assert r.status_code == 401


def test_protected_endpoint_invalid_signature_returns_401(client):
    r = client.get("/api/me", headers={"Authorization": "Bearer not.a.valid.jwt"})
    assert r.status_code == 401


# ─── Requirement: Token 刷新与旋转 ─────────────────────────────────────

def test_refresh_success_rotates_token(client, registered, db_session):
    old_refresh = registered["refresh"]
    r = client.post("/api/auth/refresh", json={"refresh_token": old_refresh})
    assert r.status_code == 200
    new_pair = r.json()
    assert new_pair["refresh_token"] != old_refresh

    old_record = db_session.scalar(
        select(RefreshToken).where(RefreshToken.token_hash == hash_refresh_token(old_refresh))
    )
    assert old_record is not None
    assert old_record.revoked_at is not None


def test_refresh_with_expired_token_returns_401(client, registered, db_session):
    record = db_session.scalar(
        select(RefreshToken).where(
            RefreshToken.token_hash == hash_refresh_token(registered["refresh"])
        )
    )
    assert record is not None
    record.expires_at = datetime.now(timezone.utc).replace(tzinfo=None) - timedelta(days=1)
    db_session.commit()
    r = client.post("/api/auth/refresh", json={"refresh_token": registered["refresh"]})
    assert r.status_code == 401


def test_refresh_with_revoked_token_returns_401(client, registered, db_session):
    record = db_session.scalar(
        select(RefreshToken).where(
            RefreshToken.token_hash == hash_refresh_token(registered["refresh"])
        )
    )
    record.revoked_at = datetime.now(timezone.utc).replace(tzinfo=None)
    db_session.commit()
    r = client.post("/api/auth/refresh", json={"refresh_token": registered["refresh"]})
    assert r.status_code == 401


def test_refresh_with_unknown_token_returns_401(client):
    r = client.post("/api/auth/refresh", json={"refresh_token": "totally-fake-token"})
    assert r.status_code == 401


# ─── Requirement: 登出 ─────────────────────────────────────────────────

def test_logout_revokes_refresh(client, registered, auth_headers, db_session):
    r = client.post(
        "/api/auth/logout",
        headers=auth_headers,
        json={"refresh_token": registered["refresh"]},
    )
    assert r.status_code == 204

    record = db_session.scalar(
        select(RefreshToken).where(
            RefreshToken.token_hash == hash_refresh_token(registered["refresh"])
        )
    )
    assert record is not None and record.revoked_at is not None

    r2 = client.post("/api/auth/refresh", json={"refresh_token": registered["refresh"]})
    assert r2.status_code == 401


def test_logout_without_auth_returns_401(client, registered):
    r = client.post(
        "/api/auth/logout",
        json={"refresh_token": registered["refresh"]},
    )
    assert r.status_code == 401


# ─── Requirement: 密码存储安全 ─────────────────────────────────────────

def test_password_hash_is_argon2(client, registered, db_session):
    user = db_session.scalar(select(User).where(User.email == registered["email"]))
    assert user.password_hash.startswith(("$argon2id$", "$argon2i$", "$argon2d$"))
    assert registered["password"] not in user.password_hash


def test_responses_never_leak_password_or_hash(client, registered, auth_headers):
    # register response
    r1 = client.post(
        "/api/auth/register",
        json={"email": "bob@example.com", "password": "strongpass1"},
    )
    body = r1.json()
    assert "password" not in body and "password_hash" not in body

    # login response
    r2 = client.post(
        "/api/auth/login",
        json={"email": registered["email"], "password": registered["password"]},
    )
    body = r2.json()
    assert "password" not in body and "password_hash" not in body

    # /me response
    r3 = client.get("/api/me", headers=auth_headers)
    body = r3.json()
    assert "password" not in body and "password_hash" not in body
