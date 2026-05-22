from __future__ import annotations

from functools import lru_cache
from typing import Any

from supabase import Client, create_client

from app.core.config import get_settings


class SupabaseRepositoryError(RuntimeError):
    """Raised when Supabase persistence operations fail."""


@lru_cache(maxsize=1)
def get_supabase_client() -> Client:
    settings = get_settings()
    if not settings.supabase_url or not settings.supabase_service_role_key:
        raise SupabaseRepositoryError(
            "SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required for persistence."
        )
    return create_client(settings.supabase_url, settings.supabase_service_role_key)


def response_data(response: Any) -> Any:
    return getattr(response, "data", None)
