"""Request-scoped LLM usage collection middleware."""

from __future__ import annotations

import logging
from contextvars import ContextVar

from starlette.middleware.base import BaseHTTPMiddleware
from starlette.requests import Request
from starlette.responses import Response

from src.apps.core.config import get_settings
from src.apps.dependencies.supabase import get_supabase_client
from src.apps.repositories.llm_token_log_repository import LLMTokenLogRepository
from src.apps.schemas.llm_usage import LLMUsageRecord
from src.apps.services.llm_token_logging_service import LLMTokenLoggingService

logger = logging.getLogger(__name__)

_collector_var: ContextVar["LLMUsageCollector | None"] = ContextVar(
    "llm_usage_collector",
    default=None,
)


class LLMUsageCollector:
    """Collect usage events emitted by provider adapters during one request."""

    def __init__(self) -> None:
        self.records: list[LLMUsageRecord] = []

    def record_usage(
        self,
        *,
        model_name: str,
        prompt_tokens: int,
        completion_tokens: int,
    ) -> None:
        self.records.append(
            LLMUsageRecord(
                model_name=model_name,
                prompt_tokens=prompt_tokens,
                completion_tokens=completion_tokens,
            )
        )


def get_llm_usage_collector() -> LLMUsageCollector | None:
    """Return the active request collector when one exists."""
    return _collector_var.get()


def record_llm_usage(
    *,
    model_name: str,
    prompt_tokens: int,
    completion_tokens: int,
) -> None:
    """Record provider usage for the active request."""
    collector = get_llm_usage_collector()
    if collector is None:
        return
    collector.record_usage(
        model_name=model_name,
        prompt_tokens=prompt_tokens,
        completion_tokens=completion_tokens,
    )


class LLMUsageLoggingMiddleware(BaseHTTPMiddleware):
    """Flush request-scoped LLM token usage into the database."""

    async def dispatch(self, request: Request, call_next) -> Response:
        collector = LLMUsageCollector()
        request.state.llm_usage_collector = collector
        token = _collector_var.set(collector)
        try:
            response = await call_next(request)
            await self._flush(request, collector)
            return response
        finally:
            _collector_var.reset(token)

    async def _flush(self, request: Request, collector: LLMUsageCollector) -> None:
        if not collector.records:
            return
        if not get_settings().LLM_USAGE_LOGGING_ENABLED:
            return
        try:
            service = getattr(request.app.state, "llm_token_log_service", None)
            if service is None:
                service = LLMTokenLoggingService(
                    LLMTokenLogRepository(get_supabase_client())
                )
                request.app.state.llm_token_log_service = service
            await service.log_records(
                user_id=getattr(request.state, "user_id", None),
                records=collector.records,
            )
        except Exception:
            logger.exception("Failed to persist LLM token usage")
