"""Covers ai-chat capability scenarios for the backend slice."""
from __future__ import annotations

from typing import AsyncIterator, List

import pytest
from sqlalchemy import select

from app.api import chat as chat_api
from app.models import Conversation, Message


# ─── Helpers ──────────────────────────────────────────────────────────


def _register(client, email: str, password: str) -> dict:
    r = client.post(
        "/api/auth/register",
        json={"email": email, "password": password},
    )
    assert r.status_code == 201, r.text
    return r.json()


def _bearer(tokens: dict) -> dict:
    return {"Authorization": f"Bearer {tokens['access_token']}"}


# ─── Requirement: 对话与消息持久化 ─────────────────────────────────────


def test_create_conversation(client, auth_headers, db_session):
    r = client.post("/api/chat/conversations", headers=auth_headers, json={"title": "我的对话"})
    assert r.status_code == 201
    body = r.json()
    assert body["title"] == "我的对话"
    assert isinstance(body["id"], int)

    conv = db_session.scalar(select(Conversation).where(Conversation.id == body["id"]))
    assert conv is not None
    assert conv.user_id == 1


def test_create_conversation_default_title(client, auth_headers):
    r = client.post("/api/chat/conversations", headers=auth_headers, json={})
    assert r.status_code == 201
    assert r.json()["title"] == "新对话"


def test_list_my_conversations_excludes_others(client, registered, auth_headers):
    # User 1 (alice) creates 2 conversations
    client.post("/api/chat/conversations", headers=auth_headers, json={"title": "A"})
    client.post("/api/chat/conversations", headers=auth_headers, json={"title": "B"})

    # User 2 (bob) creates 1
    bob_tokens = _register(client, "bob@example.com", "bobpass123")
    client.post("/api/chat/conversations", headers=_bearer(bob_tokens), json={"title": "Z"})

    # Alice should see only her two
    r = client.get("/api/chat/conversations", headers=auth_headers)
    assert r.status_code == 200
    titles = {c["title"] for c in r.json()}
    assert titles == {"A", "B"}


def test_get_conversation_detail(client, auth_headers):
    r = client.post("/api/chat/conversations", headers=auth_headers, json={"title": "T"})
    conv_id = r.json()["id"]
    r = client.get(f"/api/chat/conversations/{conv_id}", headers=auth_headers)
    assert r.status_code == 200
    body = r.json()
    assert body["id"] == conv_id
    assert body["messages"] == []


# ─── Requirement: 对话访问控制 ─────────────────────────────────────────


def test_unauthenticated_returns_401(client):
    assert client.get("/api/chat/conversations").status_code == 401
    assert client.post("/api/chat/conversations", json={}).status_code == 401
    assert client.get("/api/chat/conversations/1").status_code == 401
    assert client.post("/api/chat/conversations/1/messages", json={"content": "x"}).status_code == 401


def test_access_other_users_conversation_returns_404(client, auth_headers):
    # Alice creates a conversation
    r = client.post("/api/chat/conversations", headers=auth_headers, json={"title": "secret"})
    conv_id = r.json()["id"]

    # Bob registers and tries to access it
    bob_tokens = _register(client, "bob@example.com", "bobpass123")
    bob_headers = _bearer(bob_tokens)

    r = client.get(f"/api/chat/conversations/{conv_id}", headers=bob_headers)
    assert r.status_code == 404
    # Body should NOT expose existence
    detail = r.json().get("detail", "")
    assert "secret" not in detail


def test_send_message_to_others_conversation_returns_404(client, auth_headers):
    r = client.post("/api/chat/conversations", headers=auth_headers, json={})
    conv_id = r.json()["id"]

    bob_tokens = _register(client, "bob@example.com", "bobpass123")
    r = client.post(
        f"/api/chat/conversations/{conv_id}/messages",
        headers=_bearer(bob_tokens),
        json={"content": "你好"},
    )
    assert r.status_code == 404


# ─── Requirement: 流式消息端点 ─────────────────────────────────────────


def _install_mock_stream(monkeypatch, chunks: List[str]):
    async def fake_provider(_messages):  # noqa: ARG001
        for c in chunks:
            yield c

    monkeypatch.setattr(chat_api, "stream_provider", fake_provider)


def _install_error_stream(monkeypatch, exc_factory):
    async def failing_provider(_messages):  # noqa: ARG001
        raise exc_factory()
        yield  # pragma: no cover (mark as async generator)

    monkeypatch.setattr(chat_api, "stream_provider", failing_provider)


def _parse_sse(text: str) -> List[dict]:
    import json
    events = []
    for line in text.split("\n"):
        if line.startswith("data:"):
            events.append(json.loads(line[5:].strip()))
    return events


def test_send_message_streams_and_persists(client, auth_headers, db_session, monkeypatch):
    _install_mock_stream(monkeypatch, ["你", "好", "！"])
    r = client.post("/api/chat/conversations", headers=auth_headers, json={})
    conv_id = r.json()["id"]

    r = client.post(
        f"/api/chat/conversations/{conv_id}/messages",
        headers=auth_headers,
        json={"content": "hi"},
    )
    assert r.status_code == 200
    assert r.headers["content-type"].startswith("text/event-stream")
    events = _parse_sse(r.text)
    deltas = [e["delta"] for e in events if "delta" in e]
    done = [e for e in events if e.get("done")]
    assert "".join(deltas) == "你好！"
    assert len(done) == 1
    assert isinstance(done[0]["message_id"], int)

    # Both messages persisted; system prompt NOT persisted
    msgs = db_session.scalars(select(Message).where(Message.conversation_id == conv_id)).all()
    roles = [m.role for m in msgs]
    assert roles == ["user", "assistant"]
    assert "system" not in roles


def test_first_message_renames_default_title(client, auth_headers, db_session, monkeypatch):
    _install_mock_stream(monkeypatch, ["ok"])
    r = client.post("/api/chat/conversations", headers=auth_headers, json={})
    conv_id = r.json()["id"]
    long_msg = "今天复习了高数下的多元微积分"

    client.post(
        f"/api/chat/conversations/{conv_id}/messages",
        headers=auth_headers,
        json={"content": long_msg},
    )

    conv = db_session.scalar(select(Conversation).where(Conversation.id == conv_id))
    assert conv.title.startswith("今天复习")
    assert len(conv.title) <= 30


def test_send_message_blank_content_returns_422(client, auth_headers):
    r = client.post("/api/chat/conversations", headers=auth_headers, json={})
    conv_id = r.json()["id"]
    r = client.post(
        f"/api/chat/conversations/{conv_id}/messages",
        headers=auth_headers,
        json={"content": "   "},
    )
    assert r.status_code == 422


def test_send_message_too_long_returns_422(client, auth_headers):
    r = client.post("/api/chat/conversations", headers=auth_headers, json={})
    conv_id = r.json()["id"]
    r = client.post(
        f"/api/chat/conversations/{conv_id}/messages",
        headers=auth_headers,
        json={"content": "x" * 9000},
    )
    assert r.status_code == 422


def test_send_message_deepseek_failure_yields_error_frame(
    client, auth_headers, db_session, monkeypatch
):
    from app.services.deepseek_client import DeepSeekError

    _install_error_stream(monkeypatch, lambda: DeepSeekError("boom"))
    r = client.post("/api/chat/conversations", headers=auth_headers, json={})
    conv_id = r.json()["id"]

    r = client.post(
        f"/api/chat/conversations/{conv_id}/messages",
        headers=auth_headers,
        json={"content": "hi"},
    )
    assert r.status_code == 200
    events = _parse_sse(r.text)
    errors = [e for e in events if "error" in e]
    assert len(errors) == 1
    assert errors[0]["error"] == "AI 服务暂时不可用"
    # Raw upstream error MUST NOT leak
    assert "boom" not in r.text

    # User message persisted; assistant NOT persisted
    msgs = db_session.scalars(select(Message).where(Message.conversation_id == conv_id)).all()
    assert [m.role for m in msgs] == ["user"]


# ─── Requirement: 个性化 System Prompt ─────────────────────────────────


def test_system_prompt_includes_user_fields(client, auth_headers, monkeypatch):
    captured: dict = {}

    async def capturing_provider(messages):
        captured["messages"] = messages
        yield "ok"

    monkeypatch.setattr(chat_api, "stream_provider", capturing_provider)

    r = client.post("/api/chat/conversations", headers=auth_headers, json={})
    conv_id = r.json()["id"]
    client.post(
        f"/api/chat/conversations/{conv_id}/messages",
        headers=auth_headers,
        json={"content": "hi"},
    )

    msgs = captured["messages"]
    assert msgs[0]["role"] == "system"
    sys_text = msgs[0]["content"]
    # alice's email local part
    assert "alice" in sys_text
    # streak_days = 0, level = 1 (defaults from registration)
    assert "0" in sys_text and "1" in sys_text


def test_context_hint_appears_in_system_prompt(client, auth_headers, monkeypatch):
    captured: dict = {}

    async def capturing_provider(messages):
        captured["messages"] = messages
        yield "ok"

    monkeypatch.setattr(chat_api, "stream_provider", capturing_provider)

    r = client.post("/api/chat/conversations", headers=auth_headers, json={})
    conv_id = r.json()["id"]
    client.post(
        f"/api/chat/conversations/{conv_id}/messages",
        headers=auth_headers,
        json={"content": "hi", "context_hint": "本周完成 9/15 目标"},
    )

    sys_text = captured["messages"][0]["content"]
    assert "本周完成 9/15 目标" in sys_text


# ─── Requirement: API Key 保护 ─────────────────────────────────────────


def test_missing_api_key_returns_503(client, auth_headers, monkeypatch):
    # Reset to real provider so the key gate is enforced
    monkeypatch.setattr(chat_api, "stream_provider", chat_api._real_stream_provider)
    from app.config import settings as live_settings

    monkeypatch.setattr(live_settings, "deepseek_api_key", None)

    r = client.post("/api/chat/conversations", headers=auth_headers, json={})
    conv_id = r.json()["id"]
    r = client.post(
        f"/api/chat/conversations/{conv_id}/messages",
        headers=auth_headers,
        json={"content": "hi"},
    )
    assert r.status_code == 503
    assert r.json()["detail"] == "AI 服务暂时不可用"


def test_silence_provider_produces_error(client, auth_headers, monkeypatch):
    """When the provider yields no content at all, response should signal error rather than persist empty assistant."""
    async def empty_provider(_messages):  # noqa: ARG001
        if False:
            yield ""  # pragma: no cover

    monkeypatch.setattr(chat_api, "stream_provider", empty_provider)
    r = client.post("/api/chat/conversations", headers=auth_headers, json={})
    conv_id = r.json()["id"]
    r = client.post(
        f"/api/chat/conversations/{conv_id}/messages",
        headers=auth_headers,
        json={"content": "hi"},
    )
    events = _parse_sse(r.text)
    assert any("error" in e for e in events)
    assert not any(e.get("done") for e in events)
