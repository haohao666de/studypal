from __future__ import annotations

from datetime import datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict, EmailStr, HttpUrl


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    email: EmailStr
    avatar_url: Optional[str] = None
    streak_days: int
    level: int
    created_at: datetime


class ProfileUpdateIn(BaseModel):
    # extra="forbid" rejects any field not declared here (email / level / streak_days / password).
    # See user-profile spec: "尝试更新受限字段 → 422" and "streak_days 与 level 只读".
    model_config = ConfigDict(extra="forbid")

    avatar_url: Optional[HttpUrl] = None
