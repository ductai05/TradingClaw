from __future__ import annotations

from datetime import datetime, timezone
from uuid import UUID, uuid4

import pytest
from fastapi.testclient import TestClient

from app.dependencies.auth import AuthenticatedUser, get_current_user
from app.dependencies.services import get_profile_service
from app.main import app


TEST_USER_ID = UUID("11111111-1111-1111-1111-111111111111")


class FakeProfileService:
    def __init__(self) -> None:
        self.profile = {
            "id": str(uuid4()),
            "user_id": str(TEST_USER_ID),
            "full_name": "Test User",
            "email": "test@example.com",
            "risk_level": "medium",
            "investment_goal": "Long-term growth",
            "onboarding_completed": True,
            "created_at": datetime.now(timezone.utc).isoformat(),
            "updated_at": datetime.now(timezone.utc).isoformat(),
        }

    def get_profile(self, user_id: UUID) -> dict:
        assert user_id == TEST_USER_ID
        return self.profile


@pytest.fixture
def test_client() -> TestClient:
    app.dependency_overrides.clear()

    def current_user_override() -> AuthenticatedUser:
        return AuthenticatedUser(
            user_id=TEST_USER_ID,
            email="test@example.com",
            role="authenticated",
        )

    app.dependency_overrides[get_current_user] = current_user_override
    app.dependency_overrides[get_profile_service] = lambda: FakeProfileService()
    with TestClient(app) as client:
        yield client
    app.dependency_overrides.clear()
