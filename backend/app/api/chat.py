from __future__ import annotations

import json
import logging
from typing import AsyncIterator, Callable, List

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session

from app.config import settings
from app.database import get_db
from app.models import User
from app.schemas.chat import (
    ConversationCreateIn,
    ConversationDetailOut,
    ConversationOut,
    MessageOut,
    SendMessageIn,
)
from app.security import get_current_user
from app.services import chat_service
from app.services.deepseek_client import DeepSeekClient, DeepSeekError
from app.services.prompt_builder import build_system_message

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/chat", tags=["chat"])

HISTORY_LIMIT = 20
UNAVAILABLE_DETAIL = "AI 服务暂时不可用"

# Module-level seam: tests can monkeypatch `stream_provider` with an async generator
# of (messages: list[dict]) -> AsyncIterator[str] to avoid hitting DeepSeek.
StreamProvider = Callable[[List[dict]], AsyncIterator[str]]


async def _real_stream_provider(messages: List[dict]) -> AsyncIterator[str]:
    if not settings.deepseek_api_key:
        raise DeepSeekError("missing API key")
    client = DeepSeekClient(
        api_key=settings.deepseek_api_key,
        base=settings.deepseek_api_base,
        model=settings.deepseek_model,
    )
    async for delta in client.stream_chat(messages):
        yield delta


stream_provider: StreamProvider = _real_stream_provider


def _require_key() -> None:
    if not settings.deepseek_api_key:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail=UNAVAILABLE_DETAIL
        )


@router.post("/conversations", response_model=ConversationOut, status_code=status.HTTP_201_CREATED)
def create_conversation(
    payload: ConversationCreateIn,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return chat_service.create_conversation(db, user, payload.title)


@router.get("/conversations", response_model=List[ConversationOut])
def list_conversations(
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return chat_service.list_conversations(db, user)


@router.get("/conversations/{conversation_id}", response_model=ConversationDetailOut)
def get_conversation_detail(
    conversation_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    conv = chat_service.get_conversation(db, user, conversation_id)
    messages = chat_service.list_messages(db, conv)
    return ConversationDetailOut(
        id=conv.id,
        title=conv.title,
        created_at=conv.created_at,
        updated_at=conv.updated_at,
        messages=[MessageOut.model_validate(m) for m in messages],
    )


def _sse(payload: dict) -> str:
    return f"data: {json.dumps(payload, ensure_ascii=False)}\n\n"


@router.post("/conversations/{conversation_id}/messages")
async def send_message(
    conversation_id: int,
    payload: SendMessageIn,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    # Resource & input validation must precede service-availability check, otherwise
    # cross-user 404 and content-validation 422 would be masked by a 503 when key is missing.
    conv = chat_service.get_conversation(db, user, conversation_id)
    if not payload.content.strip():
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail="content must not be blank"
        )
    if stream_provider is _real_stream_provider:
        # Only enforce key presence when using the real provider; tests inject their own.
        _require_key()

    # Persist user message first so a failed AI generation doesn't lose user input.
    chat_service.append_message(db, conv, role="user", content=payload.content)

    history = chat_service.list_messages(db, conv, limit=HISTORY_LIMIT)
    upstream_messages: List[dict] = [
        {"role": "system", "content": build_system_message(user, payload.context_hint)},
    ]
    for m in history:
        upstream_messages.append({"role": m.role, "content": m.content})

    async def event_stream() -> AsyncIterator[str]:
        buffer: List[str] = []
        try:
            async for delta in stream_provider(upstream_messages):
                buffer.append(delta)
                yield _sse({"delta": delta})
        except DeepSeekError as exc:
            logger.warning("DeepSeek error during stream: %s", exc)
            yield _sse({"error": UNAVAILABLE_DETAIL})
            return
        except Exception:
            logger.exception("Unexpected error during stream")
            yield _sse({"error": UNAVAILABLE_DETAIL})
            return

        full = "".join(buffer).strip()
        if not full:
            yield _sse({"error": UNAVAILABLE_DETAIL})
            return

        assistant_msg = chat_service.append_message(db, conv, role="assistant", content=full)
        yield _sse({"done": True, "message_id": assistant_msg.id})

    return StreamingResponse(
        event_stream(),
        media_type="text/event-stream",
        headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"},
    )
