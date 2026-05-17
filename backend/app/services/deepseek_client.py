from __future__ import annotations

import json
import logging
from typing import AsyncIterator, List

import httpx

logger = logging.getLogger(__name__)


class DeepSeekError(Exception):
    """Raised on any failure talking to DeepSeek. Caller must NOT surface raw details."""


class DeepSeekClient:
    """Thin async client over DeepSeek's OpenAI-compatible /chat/completions endpoint."""

    def __init__(self, api_key: str, base: str, model: str):
        if not api_key:
            raise DeepSeekError("DEEPSEEK_API_KEY is not configured")
        self._api_key = api_key
        self._base = base.rstrip("/")
        self._model = model

    async def stream_chat(self, messages: List[dict]) -> AsyncIterator[str]:
        """Yield content deltas as they arrive. Raises DeepSeekError on any failure."""
        url = f"{self._base}/v1/chat/completions"
        headers = {
            "Authorization": f"Bearer {self._api_key}",
            "Content-Type": "application/json",
            "Accept": "text/event-stream",
        }
        payload = {
            "model": self._model,
            "messages": messages,
            "stream": True,
        }
        timeout = httpx.Timeout(60.0, read=120.0)
        try:
            async with httpx.AsyncClient(timeout=timeout) as client:
                async with client.stream("POST", url, headers=headers, json=payload) as resp:
                    if resp.status_code >= 400:
                        body = await resp.aread()
                        logger.warning("DeepSeek HTTP %s: %s", resp.status_code, body[:300])
                        raise DeepSeekError(f"upstream status {resp.status_code}")
                    async for line in resp.aiter_lines():
                        if not line or not line.startswith("data:"):
                            continue
                        data = line[5:].strip()
                        if not data:
                            continue
                        if data == "[DONE]":
                            return
                        try:
                            obj = json.loads(data)
                        except json.JSONDecodeError:
                            logger.debug("non-JSON SSE line: %r", data[:120])
                            continue
                        choices = obj.get("choices") or []
                        if not choices:
                            continue
                        delta = choices[0].get("delta") or {}
                        content = delta.get("content")
                        if content:
                            yield content
        except DeepSeekError:
            raise
        except (httpx.HTTPError, httpx.TimeoutException) as exc:
            logger.warning("DeepSeek transport error: %s", exc)
            raise DeepSeekError("transport error") from exc
        except Exception as exc:  # noqa: BLE001
            logger.exception("Unexpected DeepSeek error")
            raise DeepSeekError("unexpected error") from exc
