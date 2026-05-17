from __future__ import annotations

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import User
from app.schemas.user import ProfileUpdateIn, UserOut
from app.security import get_current_user
from app.services import user_service

router = APIRouter(prefix="/api", tags=["users"])


@router.get("/me", response_model=UserOut)
def get_me(user: User = Depends(get_current_user)) -> User:
    return user


@router.patch("/me", response_model=UserOut)
def patch_me(
    payload: ProfileUpdateIn,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> User:
    data = payload.model_dump(exclude_unset=True)
    if "avatar_url" in data:
        url = data["avatar_url"]
        new_avatar = str(url) if url is not None else None
        user_service.update_avatar(db, user, new_avatar)
    return user
