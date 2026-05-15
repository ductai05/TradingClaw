from __future__ import annotations

from datetime import datetime, timezone
from uuid import UUID, uuid4

import pytest
from pydantic import ValidationError

from app.dependencies.auth import AuthenticatedUser, get_current_user
from app.dependencies.services import get_agent_result_service
from app.main import app
from app.repositories.agent_results import AgentResultRepository
from app.schemas.agent_results import AgentResultCreate, Recommendation
from app.services.agent_results import AgentResultService


class InMemoryAgentResultRepository(AgentResultRepository):
    def __init__(self) -> None:
        self.rows: list[dict] = []

    def create(self, payload: dict) -> dict:
        row = {
            "id": str(uuid4()),
            "created_at": datetime.now(timezone.utc).isoformat(),
            **payload,
        }
        self.rows.append(row)
        return row

    def list_by_user_id(
        self,
        user_id: str,
        asset_symbol: str | None = None,
        limit: int = 50,
    ) -> list[dict]:
        rows = [row for row in self.rows if row["user_id"] == user_id]
        if asset_symbol:
            rows = [row for row in rows if row["asset_symbol"] == asset_symbol]
        return rows[:limit]


def test_agent_result_validation_and_user_specific_listing() -> None:
    user_id = UUID("44444444-4444-4444-4444-444444444444")
    service = AgentResultService(InMemoryAgentResultRepository())

    created = service.submit_result(
        AgentResultCreate(
            user_id=user_id,
            agent_name="risk-agent",
            asset_symbol="btc",
            insight_type="risk",
            summary="Volatility is elevated.",
            recommendation=Recommendation.watch,
            confidence_score=0.8,
            payload={"source": "unit-test"},
        )
    )

    assert created["asset_symbol"] == "BTC"
    listed = service.list_for_user(user_id, asset_symbol="btc")
    assert len(listed) == 1
    assert listed[0]["user_id"] == str(user_id)

    with pytest.raises(ValidationError):
        AgentResultCreate(
            user_id=user_id,
            agent_name="risk-agent",
            asset_symbol="BTC",
            insight_type="risk",
            summary="Invalid confidence.",
            confidence_score=1.5,
        )


def test_agent_result_ingest_and_frontend_retrieval_routes(test_client) -> None:
    user_id = UUID("11111111-1111-1111-1111-111111111111")
    service = AgentResultService(InMemoryAgentResultRepository())

    app.dependency_overrides[get_agent_result_service] = lambda: service
    app.dependency_overrides[get_current_user] = lambda: AuthenticatedUser(
        user_id=user_id,
        email="test@example.com",
        role="authenticated",
    )

    ingest_response = test_client.post(
        "/api/v1/agent-results",
        json={
            "user_id": str(user_id),
            "agent_name": "portfolio-agent",
            "asset_symbol": "VNM",
            "insight_type": "opportunity",
            "summary": "Momentum improved.",
            "recommendation": "watch",
            "confidence_score": 0.72,
            "payload": {"window": "daily"},
        },
    )
    list_response = test_client.get("/api/v1/agent-results/me?asset_symbol=VNM")

    assert ingest_response.status_code == 201
    assert list_response.status_code == 200
    assert list_response.json()[0]["asset_symbol"] == "VNM"
