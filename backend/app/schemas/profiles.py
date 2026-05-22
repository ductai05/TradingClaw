from __future__ import annotations

from datetime import datetime
from enum import Enum
from typing import Any
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, field_validator


class RiskLevel(str, Enum):
    low = "low"
    medium = "medium"
    high = "high"


class UserProfileCreate(BaseModel):
    full_name: str | None = Field(default=None, max_length=120)
    email: str | None = Field(default=None, max_length=254)
    risk_level: RiskLevel | None = None
    investment_goal: str | None = Field(default=None, max_length=500)
    onboarding_completed: bool = False
    user_state: dict[str, Any] = Field(default_factory=dict)

    @field_validator("email")
    @classmethod
    def validate_email(cls, value: str | None) -> str | None:
        if value is None:
            return value
        normalized = value.strip().lower()
        if "@" not in normalized or normalized.startswith("@") or normalized.endswith("@"):
            raise ValueError("email must be a valid email address")
        return normalized


class UserProfileUpdate(BaseModel):
    full_name: str | None = Field(default=None, max_length=120)
    email: str | None = Field(default=None, max_length=254)
    risk_level: RiskLevel | None = None
    investment_goal: str | None = Field(default=None, max_length=500)
    onboarding_completed: bool | None = None
    user_state: dict[str, Any] | None = None

    @field_validator("email")
    @classmethod
    def validate_email(cls, value: str | None) -> str | None:
        return UserProfileCreate.validate_email(value)


class UserProfileResponse(BaseModel):
    id: UUID
    user_id: UUID
    full_name: str | None = None
    email: str | None = None
    risk_level: RiskLevel | None = None
    investment_goal: str | None = None
    onboarding_completed: bool
    user_state: dict[str, Any] = Field(default_factory=dict)
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True, extra="ignore")
