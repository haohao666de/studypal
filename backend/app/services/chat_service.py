from __future__ import annotations

from datetime import datetime, timezone
from typing import List, Optional

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import Conversation, Message, User

DEFAULT_TITLE = "新对话"
TITLE_FROM_FIRST_MSG_LEN = 30


def _utcnow_naive() -> datetime:
    return datetime.now(timezone.utc).replace(tzinfo=None)


def create_conversation(db: Session, user: User, title: Optional[str]) -> Conversation:
    conv = Conversation(user_id=user.id, title=title or DEFAULT_TITLE)
    db.add(conv)
    db.commit()
    db.refresh(conv)
    return conv


def list_conversations(db: Session, user: User) -> List[Conversation]:
    stmt = (
        select(Conversation)
        .where(Conversation.user_id == user.id)
        .order_by(Conversation.updated_at.desc())
    )
    return list(db.scalars(stmt))


def get_conversation(db: Session, user: User, conversation_id: int) -> Conversation:
    """Return conversation owned by user; raise 404 for missing or cross-user access."""
    stmt = select(Conversation).where(
        Conversation.id == conversation_id,
        Conversation.user_id == user.id,
    )
    conv = db.scalar(stmt)
    if conv is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Conversation not found")
    return conv


def list_messages(db: Session, conv: Conversation, limit: Optional[int] = None) -> List[Message]:
    stmt = (
        select(Message)
        .where(Message.conversation_id == conv.id)
        .order_by(Message.created_at.asc(), Message.id.asc())
    )
    if limit is not None:
        # Take the most recent `limit` messages but return in chronological order.
        recent_stmt = (
            select(Message)
            .where(Message.conversation_id == conv.id)
            .order_by(Message.created_at.desc(), Message.id.desc())
            .limit(limit)
        )
        recent = list(db.scalars(recent_stmt))
        return list(reversed(recent))
    return list(db.scalars(stmt))


def append_message(db: Session, conv: Conversation, role: str, content: str) -> Message:
    if role not in ("user", "assistant"):
        raise ValueError(f"invalid role: {role}")
    msg = Message(conversation_id=conv.id, role=role, content=content)
    db.add(msg)

    # Touch conv.updated_at; for the first user message in a default-titled conv, derive a title.
    conv.updated_at = _utcnow_naive()
    if role == "user" and conv.title == DEFAULT_TITLE:
        derived = content.strip().splitlines()[0][:TITLE_FROM_FIRST_MSG_LEN]
        if derived:
            conv.title = derived

    db.commit()
    db.refresh(msg)
    db.refresh(conv)
    return msg
