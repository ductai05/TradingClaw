"""Server-side Gemini LLM client used by backend AI features."""

from __future__ import annotations

import itertools
import json
import logging
from dataclasses import dataclass
from typing import Any

import httpx

from src.apps.core.config import Settings
from src.apps.middleware.llm_usage_logging import record_llm_usage

logger = logging.getLogger(__name__)


@dataclass(frozen=True)
class GeminiLLMResult:
    """Text returned by Gemini plus safe model metadata."""

    text: str
    model_name: str


class GeminiLLMClient:
    """Minimal Gemini generateContent client.

    The browser never provides or receives Gemini API keys. Keys are read only
    from backend environment variables.
    """

    _index_counter = itertools.count(0)

    def __init__(
        self,
        *,
        settings: Settings,
        http_client: httpx.AsyncClient | None = None,
    ) -> None:
        self._settings = settings
        self._owns_client = http_client is None
        self._http = http_client or httpx.AsyncClient(
            timeout=httpx.Timeout(settings.GEMINI_LLM_TIMEOUT_SECONDS)
        )

    async def close(self) -> None:
        if self._owns_client:
            await self._http.aclose()

    @property
    def configured(self) -> bool:
        return bool(self._api_keys())

    def _api_keys(self) -> list[str]:
        keys = []
        for raw in (self._settings.GEMINI_API_KEYS, self._settings.GEMINI_API_KEY):
            if raw:
                for key in raw.split(","):
                    k = key.strip()
                    if k and not k.startswith("<your-") and k not in keys:
                        keys.append(k)
        return keys

    def _model_name(self) -> str:
        return self._settings.GEMINI_LLM_MODEL.strip() or "gemini-2.5-flash"

    async def generate_text(
        self,
        prompt: str,
        *,
        response_mime_type: str | None = None,
        response_schema: dict[str, Any] | None = None,
    ) -> GeminiLLMResult | None:
        keys = self._api_keys()
        if not keys:
            return None

        idx = next(self._index_counter) % len(keys)
        api_key = keys[idx]
        model = self._model_name()
        url = (
            "https://generativelanguage.googleapis.com/v1beta/models/"
            f"{model}:generateContent?key={api_key}"
        )
        payload: dict[str, Any] = {
            "contents": [{"parts": [{"text": prompt}]}],
        }
        generation_config: dict[str, Any] = {}
        if response_mime_type:
            generation_config["responseMimeType"] = response_mime_type
        if response_schema:
            generation_config["responseSchema"] = response_schema
        if generation_config:
            payload["generationConfig"] = generation_config

        try:
            response = await self._http.post(
                url,
                json=payload,
                headers={"Content-Type": "application/json"},
                timeout=self._settings.GEMINI_LLM_TIMEOUT_SECONDS,
            )
            if response.status_code != 200:
                logger.warning("Gemini API returned status %s", response.status_code)
                return None

            body = response.json()
            self._record_usage(body, model)
            text = self._extract_text(body)
            if not text:
                logger.warning("Gemini API returned no text content")
                return None
            return GeminiLLMResult(text=text, model_name=model)
        except Exception as exc:  # noqa: BLE001
            logger.warning("Gemini API call failed: %s", type(exc).__name__)
            return None

    async def generate_json(
        self,
        prompt: str,
        *,
        response_schema: dict[str, Any] | None = None,
    ) -> tuple[dict[str, Any], str] | None:
        result = await self.generate_text(
            prompt,
            response_mime_type="application/json",
            response_schema=response_schema,
        )
        if result is None:
            return None

        parsed = self.parse_json_text(result.text)
        if parsed is None:
            return None
        return parsed, result.model_name

    @staticmethod
    def parse_json_text(text: str) -> dict[str, Any] | None:
        content = text.strip()
        if "```json" in content:
            content = content.split("```json", 1)[1].split("```", 1)[0].strip()
        elif "```" in content:
            content = content.split("```", 1)[1].split("```", 1)[0].strip()
        try:
            parsed = json.loads(content)
        except (json.JSONDecodeError, ValueError):
            return None
        return parsed if isinstance(parsed, dict) else None

    @staticmethod
    def _extract_text(body: dict[str, Any]) -> str | None:
        candidates = body.get("candidates")
        if not isinstance(candidates, list) or not candidates:
            return None
        content = candidates[0].get("content")
        if not isinstance(content, dict):
            return None
        parts = content.get("parts")
        if not isinstance(parts, list) or not parts:
            return None
        text = parts[0].get("text")
        return text.strip() if isinstance(text, str) and text.strip() else None

    @staticmethod
    def _record_usage(body: dict[str, Any], model: str) -> None:
        usage = body.get("usageMetadata")
        if not isinstance(usage, dict):
            return
        prompt_tokens = usage.get("promptTokenCount")
        completion_tokens = usage.get("candidatesTokenCount")
        if isinstance(prompt_tokens, int) and isinstance(completion_tokens, int):
            record_llm_usage(
                model_name=model,
                prompt_tokens=prompt_tokens,
                completion_tokens=completion_tokens,
            )
