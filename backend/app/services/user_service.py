from __future__ import annotations

from typing import Optional

from sqlalchemy.orm import Session

from app.models import User


def update_avatar(db: Session, user: User, avatar_url: Optional[str]) -> User:
    user.avatar_url = avatar_url
    db.commit()
    db.refresh(user)
    return user
