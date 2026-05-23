"""Health-check response schema."""

from __future__ import annotations

from pydantic import BaseModel


class HealthResponse(BaseModel):
    """Returned by ``GET /health``."""

    status: str
    environment: str
