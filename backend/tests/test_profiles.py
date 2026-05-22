from __future__ import annotations

from datetime import datetime, timezone
from uuid import UUID, uuid4

import pytest

from app.repositories.profiles import UserProfileRepository
from app.schemas.profiles import RiskLevel, UserProfileCreate, UserProfileUpdate
from app.services.exceptions import ResourceConflictError, ResourceNotFoundError
from app.services.profiles import UserProfileService


class InMemoryProfileRepository(UserProfileRepository):
    def __init__(self) -> None:
        self.row: dict | None = None

    def get_by_user_id(self, user_id: str) -> dict | None:
        if self.row and self.row["user_id"] == user_id:
            return self.row
        return None

    def create(self, payload: dict) -> dict:
        now = datetime.now(timezone.utc).isoformat()
        self.row = {
            "id": str(uuid4()),
            "created_at": now,
            "updated_at": now,
            **payload,
        }
        return self.row

    def update_by_user_id(self, user_id: str, payload: dict) -> dict | None:
        if not self.row or self.row["user_id"] != user_id:
            return None
        self.row.update(payload)
        self.row["updated_at"] = datetime.now(timezone.utc).isoformat()
        return self.row

    def delete_by_user_id(self, user_id: str) -> bool:
        if not self.row or self.row["user_id"] != user_id:
            return False
        self.row = None
        return True


def test_profile_crud_flow() -> None:
    user_id = UUID("22222222-2222-2222-2222-222222222222")
    service = UserProfileService(InMemoryProfileRepository())

    created = service.create_profile(
        user_id,
        UserProfileCreate(
            full_name="Jane Trader",
            email="JANE@example.com",
            risk_level=RiskLevel.medium,
            investment_goal="Balanced portfolio",
        ),
    )
    assert created["email"] == "jane@example.com"
    assert created["user_id"] == str(user_id)

    with pytest.raises(ResourceConflictError):
        service.create_profile(user_id, UserProfileCreate(full_name="Duplicate"))

    updated = service.update_profile(user_id, UserProfileUpdate(risk_level=RiskLevel.high))
    assert updated["risk_level"] == "high"

    fetched = service.get_profile(user_id)
    assert fetched["full_name"] == "Jane Trader"

    service.delete_profile(user_id)
    with pytest.raises(ResourceNotFoundError):
        service.get_profile(user_id)
