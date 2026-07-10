"""User-profile schemas."""

from __future__ import annotations

from datetime import datetime
from typing import Literal, Optional
from uuid import UUID

from pydantic import BaseModel


class ProfileCreate(BaseModel):
    full_name: Optional[str] = None
    email: Optional[str] = None
    risk_level: Optional[Literal["low", "medium", "high"]] = None
    investment_goal: Optional[str] = None


class ProfileUpdate(BaseModel):
    full_name: Optional[str] = None
    email: Optional[str] = None
    risk_level: Optional[Literal["low", "medium", "high"]] = None
    investment_goal: Optional[str] = None
    onboarding_completed: Optional[bool] = None


class ProfileResponse(BaseModel):
    id: UUID
    user_id: UUID
    full_name: Optional[str] = None
    email: Optional[str] = None
    risk_level: Optional[str] = None
    investment_goal: Optional[str] = None
    onboarding_completed: bool = False
    user_state: dict = {}
    created_at: datetime
    updated_at: datetime
