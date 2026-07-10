"""Health-check response schema."""

from __future__ import annotations

from pydantic import BaseModel


from typing import Optional


class HealthResponse(BaseModel):
    """Returned by ``GET /health``."""

    status: str
    environment: str
    ml_status: Optional[str] = None
    ml_message: Optional[str] = None
