"""X-Agent-Api-Key verification for LangGraph agent ingestion."""

from __future__ import annotations

import hmac
from typing import Optional

from fastapi import Depends, Header, HTTPException, status

from src.apps.core.config import Settings, get_settings


async def verify_agent_api_key(
    x_agent_api_key: Optional[str] = Header(None),
    settings: Settings = Depends(get_settings),
) -> None:
    """Validate the ``X-Agent-Api-Key`` header.

    In **development** mode the check is skipped for convenience.
    In production, a missing or invalid key returns 403.
    """
    if settings.is_development:
        return  # skip in dev

    expected = settings.AGENT_INGEST_API_KEY
    if not expected:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Agent ingestion API key is not configured on the server",
        )

    if not x_agent_api_key or not hmac.compare_digest(x_agent_api_key, expected):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Invalid or missing X-Agent-Api-Key",
        )
