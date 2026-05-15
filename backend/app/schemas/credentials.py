from __future__ import annotations

from datetime import datetime
from enum import Enum
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, SecretStr, field_validator


class ExchangeName(str, Enum):
    binance = "binance"
    vndirect = "vndirect"


class ExchangeCredentialSave(BaseModel):
    api_key: SecretStr = Field(..., min_length=1)
    secret_key: SecretStr = Field(..., min_length=1)
    key_label: str | None = Field(default=None, max_length=100)

    @field_validator("key_label")
    @classmethod
    def clean_key_label(cls, value: str | None) -> str | None:
        if value is None:
            return value
        normalized = value.strip()
        return normalized or None


class ExchangeCredentialResponse(BaseModel):
    id: UUID
    user_id: UUID
    exchange_name: ExchangeName
    key_label: str | None = None
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True, extra="ignore")
