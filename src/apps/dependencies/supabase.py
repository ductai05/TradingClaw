"""Supabase client factory — singleton using the service role key."""

from __future__ import annotations

from functools import lru_cache

from supabase import Client, create_client

from src.apps.core.config import get_settings


@lru_cache(maxsize=1)
def get_supabase_client() -> Client:
    """Return a cached Supabase client initialised with the service role key."""
    settings = get_settings()
    return create_client(settings.SUPABASE_URL, settings.SUPABASE_SERVICE_ROLE_KEY)
