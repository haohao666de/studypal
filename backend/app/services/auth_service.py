from __future__ import annotations

from datetime import datetime, timezone
from typing import Tuple

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import RefreshToken, User
from app.schemas.auth import LoginIn, RegisterIn, TokenPair
from app.security import (
    create_access_token,
    create_refresh_token,
    hash_password,
    hash_refresh_token,
    verify_password,
)

# Error detail is unified between "email not found" and "wrong password" to prevent
# account enumeration (see user-auth spec, login scenarios).
INVALID_CREDENTIALS_DETAIL = "Incorrect email or password"
INVALID_REFRESH_DETAIL = "Invalid or expired refresh token"


def _issue_token_pair(db: Session, user: User) -> TokenPair:
    access, ttl = create_access_token(user.id)
    refresh_plain, refresh_hash, expires_at = create_refresh_token()
    db.add(
        RefreshToken(
            user_id=user.id,
            token_hash=refresh_hash,
            expires_at=expires_at,
        )
    )
    db.commit()
    return TokenPair(
        access_token=access,
        refresh_token=refresh_plain,
        token_type="bearer",
        expires_in=ttl,
    )


def register(db: Session, payload: RegisterIn) -> Tuple[User, TokenPair]:
    existing = db.scalar(select(User).where(User.email == payload.email))
    if existing is not None:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Email already registered")

    user = User(
        email=payload.email,
        password_hash=hash_password(payload.password),
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    return user, _issue_token_pair(db, user)


def login(db: Session, payload: LoginIn) -> Tuple[User, TokenPair]:
    user = db.scalar(select(User).where(User.email == payload.email))
    if user is None or not verify_password(payload.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=INVALID_CREDENTIALS_DETAIL,
            headers={"WWW-Authenticate": "Bearer"},
        )
    return user, _issue_token_pair(db, user)


def _utcnow_naive() -> datetime:
    # DB stores naive UTC; align comparisons accordingly.
    return datetime.now(timezone.utc).replace(tzinfo=None)


def refresh_tokens(db: Session, plain_token: str) -> TokenPair:
    token_hash = hash_refresh_token(plain_token)
    record = db.scalar(select(RefreshToken).where(RefreshToken.token_hash == token_hash))
    if record is None or record.revoked_at is not None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=INVALID_REFRESH_DETAIL,
            headers={"WWW-Authenticate": "Bearer"},
        )
    if record.expires_at < _utcnow_naive():
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=INVALID_REFRESH_DETAIL,
            headers={"WWW-Authenticate": "Bearer"},
        )

    user = db.get(User, record.user_id)
    if user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=INVALID_REFRESH_DETAIL,
            headers={"WWW-Authenticate": "Bearer"},
        )

    # Rotate: revoke old then issue new (single transaction).
    record.revoked_at = _utcnow_naive()
    pair = _issue_token_pair(db, user)
    return pair


def logout(db: Session, user: User, plain_token: str) -> None:
    token_hash = hash_refresh_token(plain_token)
    record = db.scalar(select(RefreshToken).where(RefreshToken.token_hash == token_hash))
    if record is not None and record.user_id == user.id and record.revoked_at is None:
        record.revoked_at = _utcnow_naive()
        db.commit()
