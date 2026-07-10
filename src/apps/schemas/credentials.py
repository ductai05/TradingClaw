"""Exchange-credential schemas — SecretStr input, masked response."""

from __future__ import annotations

from datetime import datetime
from enum import Enum
from typing import Optional
from uuid import UUID

from pydantic import BaseModel, Field, SecretStr, field_validator


class CredentialConnectionStatus(str, Enum):
    """Safe credential connectivity states exposed to clients."""

    unknown = "unknown"
    connected = "connected"
    invalid = "invalid"
    timeout = "timeout"
    insufficient_permission = "insufficient_permission"
    disabled = "disabled"
    error = "error"


class CredentialCapability(str, Enum):
    """Provider capability checks supported by Backend D0.1."""

    account_balance = "account_balance"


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
                    "enabled": True,
                    "connection_status": "unknown",
                    "last_checked_at": None,
                    "last_error_code": None,
                    "last_error_message": None,
                    "capabilities": {},
                    "created_at": "2026-05-29T00:00:00Z",
                    "updated_at": "2026-05-29T00:00:00Z",
                }
            ]
        }
    }

    id: UUID
    exchange_name: str
    key_label: Optional[str] = None
    metadata: dict = Field(default_factory=dict)
    enabled: bool = True
    connection_status: CredentialConnectionStatus = CredentialConnectionStatus.unknown
    last_checked_at: datetime | None = None
    last_error_code: str | None = None
    last_error_message: str | None = None
    capabilities: dict = Field(default_factory=dict)
    created_at: datetime
    updated_at: datetime


class CredentialValidationRequest(BaseModel):
    """Request a real provider capability check."""

    capability: CredentialCapability = CredentialCapability.account_balance


class CredentialValidationResponse(BaseModel):
    """Safe result of a provider capability check."""

    exchange_name: str
    status: CredentialConnectionStatus
    capability: CredentialCapability
    checked_at: datetime
    error_code: str | None = None
    message: str | None = None
    capabilities: dict = Field(default_factory=dict)


class CredentialStateRequest(BaseModel):
    """Enable or disable a saved credential without exposing secret material."""

    enabled: bool
