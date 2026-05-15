from __future__ import annotations

from fastapi.testclient import TestClient

from app.dependencies.services import get_profile_service
from app.main import app
from tests.conftest import FakeProfileService


def test_health_check_runs() -> None:
    with TestClient(app) as client:
        response = client.get("/health")

    assert response.status_code == 200
    assert response.json()["status"] == "ok"


def test_protected_route_requires_supabase_bearer_token() -> None:
    app.dependency_overrides.clear()
    app.dependency_overrides[get_profile_service] = lambda: FakeProfileService()

    with TestClient(app) as client:
        response = client.get("/api/v1/profiles/me")

    app.dependency_overrides.clear()
    assert response.status_code == 401


def test_auth_dependency_can_be_mocked_for_route_tests(test_client: TestClient) -> None:
    response = test_client.get("/api/v1/profiles/me")

    assert response.status_code == 200
    assert response.json()["user_id"] == "11111111-1111-1111-1111-111111111111"
