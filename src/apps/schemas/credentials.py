"""Exchange-credential schemas — SecretStr input, masked response."""

from __future__ import annotations

from datetime import datetime
from typing import Optional
from uuid import UUID

from pydantic import BaseModel, SecretStr, field_validator


class CredentialCreate(BaseModel):
    """Inbound schema — ``api_key`` and ``secret_key`` are ``SecretStr``."""

    api_key: SecretStr
    secret_key: SecretStr
    key_label: Optional[str] = None

    @field_validator("api_key", "secret_key")
    @classmethod
    def must_not_be_empty(cls, v: SecretStr) -> SecretStr:
        if not v.get_secret_value().strip():
            raise ValueError("Value must not be empty")
        return v


class CredentialResponse(BaseModel):
    """Outbound schema — NO ``api_key`` / ``secret_key`` fields."""

    model_config = {
        "json_schema_extra": {
            "examples": [
                {
                    "id": "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa",
                    "exchange_name": "binance_testnet",
                    "key_label": "binance-testnet",
                    "metadata": {},
                    "created_at": "2026-05-29T00:00:00Z",
                    "updated_at": "2026-05-29T00:00:00Z",
                }
            ]
        }
    }

    id: UUID
    exchange_name: str
    key_label: Optional[str] = None
    metadata: dict = {}
    created_at: datetime
    updated_at: datetime
