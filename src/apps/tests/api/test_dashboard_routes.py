"""Route tests for Phase E0 dashboard backend/data contracts."""

from __future__ import annotations

from uuid import UUID, uuid4

import pytest

from src.apps.external.registry import ConnectorRegistry
from src.apps.services.market_data_service import MarketDataService
from src.apps.tests.conftest import (
    FakeExchangeClient,
    USER_A_ID,
    USER_B_ID,
)


class FakePortfolioRepository:
    """In-memory portfolio snapshots keyed by user_id."""

    def __init__(self) -> None:
        self.rows: list[dict] = []

        class FakeTable:
            def __init__(self, data):
                self._data = data
            def select(self, *args, **kwargs):
                return self
            def eq(self, *args, **kwargs):
                return self
            def execute(self):
                class Resp:
                    def __init__(self, data):
                        self.data = data
                return Resp(self._data)

        class FakeClient:
            def __init__(self, repo):
                self._repo = repo
            def table(self, table_name):
                if table_name == "exchange_credentials":
                    return FakeTable([{"exchange_name": "binance", "connection_status": "connected"}])
                return FakeTable([])

        self._client = FakeClient(self)

    async def list_snapshots(self, user_id: UUID, *, limit: int = 30) -> list[dict]:
        rows = [row for row in self.rows if row["user_id"] == str(user_id)]
        rows.sort(key=lambda row: row["created_at"], reverse=True)
        return rows[:limit]


class FakeNewsService:
    """Fake news service for routing tests."""

    async def get_latest_news(self, limit: int = 15) -> list[dict]:
        return [
            {
                "id": "news-1",
                "title": "Bitcoin climbs above $69,000 as ETF inflows resume",
                "snippet": "Bitcoin rallied after institutional investors resumed massive buying.",
                "summary": "Bitcoin rallied after institutional investors resumed massive buying.",
                "source": "GNews",
                "url": "https://gnews.io/bitcoin",
                "publishedAt": "2026-06-02T00:00:00Z",
                "sentiment": "positive",
                "confidence": 0.85,
                "mentionedAssets": ["BTCUSDT"],
            }
        ]


def _snapshot(
    user_id: UUID,
    total_value: str,
    created_at: str,
) -> dict:
    return {
        "id": str(uuid4()),
        "user_id": str(user_id),
        "exchange": "binance",
        "total_value_usd": total_value,
        "payload": {},
        "created_at": created_at,
    }


def _attach_market_service(test_app) -> None:
    client = FakeExchangeClient()
    registry = ConnectorRegistry()
    registry.register("binance", client)
    test_app.state.market_data_service = MarketDataService(registry)


async def _create_trailing(async_client, headers, symbol: str = "BTCUSDT"):
    response = await async_client.post(
        "/api/v1/bots/simulations",
        json={
            "simulation_type": "trailing_stop",
            "symbol": symbol,
            "config": {"entry_price": "50000.00", "trailing_distance": "2000.00"},
        },
        headers=headers,
    )
    assert response.status_code == 201
    return response.json()


async def _create_alert(async_client, headers, symbol: str = "BTCUSDT"):
    created = await _create_trailing(async_client, headers, symbol)
    sim_id = created["simulation_id"]
    await async_client.post(
        f"/api/v1/bots/simulations/{sim_id}/ticks",
        json={
            "symbol": symbol,
            "price": "53000.00",
            "timestamp": "2026-06-07T10:00:00Z",
        },
        headers=headers,
    )
    response = await async_client.post(
        f"/api/v1/bots/simulations/{sim_id}/ticks",
        json={
            "symbol": symbol,
            "price": "50900.00",
            "timestamp": "2026-06-07T10:01:00Z",
        },
        headers=headers,
    )
    assert response.status_code == 200
    return response.json()["alert"]


@pytest.mark.asyncio
async def test_dashboard_portfolio_requires_auth(async_client):
    response = await async_client.get("/api/v1/dashboard/portfolio")

    assert response.status_code == 401


@pytest.mark.asyncio
async def test_portfolio_returns_unavailable_when_snapshots_missing(
    async_client,
    auth_headers,
    test_app,
):
    test_app.state.portfolio_repository = FakePortfolioRepository()

    response = await async_client.get(
        "/api/v1/dashboard/portfolio",
        headers=auth_headers,
    )

    assert response.status_code == 200
    data = response.json()
    assert data["state"] == "unavailable"
    assert len(data["items"]) == 1
    assert data["items"][0]["state"] == "unavailable"
    assert data["unavailable_reason"] == "portfolio_snapshot_writer_missing"


@pytest.mark.asyncio
async def test_portfolio_summary_and_history_are_owner_scoped(
    async_client,
    auth_headers,
    auth_headers_b,
    test_app,
):
    repo = FakePortfolioRepository()
    repo.rows.extend(
        [
            _snapshot(USER_A_ID, "1000.00", "2026-06-07T10:00:00Z"),
            _snapshot(USER_A_ID, "900.00", "2026-06-06T10:00:00Z"),
            _snapshot(USER_B_ID, "999999.00", "2026-06-07T10:00:00Z"),
        ]
    )
    test_app.state.portfolio_repository = repo

    owner = await async_client.get(
        "/api/v1/dashboard/portfolio",
        headers=auth_headers,
    )
    other = await async_client.get(
        "/api/v1/dashboard/portfolio",
        headers=auth_headers_b,
    )
    history = await async_client.get(
        "/api/v1/dashboard/portfolio/history?limit=10",
        headers=auth_headers,
    )

    assert owner.status_code == 200
    owner_data = owner.json()
    assert owner_data["state"] == "available"
    assert len(owner_data["items"]) == 1
    owner_item = owner_data["items"][0]
    assert owner_item["exchange"] == "binance"
    assert owner_item["state"] == "available"
    assert owner_item["total_value"] == "1000.00"
    assert owner_item["absolute_change"] == "100.00"
    assert owner_item["percent_change"] == "11.11111111111111111111111111"
    assert other.json()["items"][0]["total_value"] == "999999.00"
    assert history.status_code == 200
    assert [point["total_value"] for point in history.json()["points"]] == [
        "900.00",
        "1000.00",
    ]
    assert "999999.00" not in str(history.json())


@pytest.mark.asyncio
async def test_market_trend_uses_real_ticker_ohlcv_contract_and_marks_ml_unavailable(
    async_client,
    auth_headers,
    test_app,
):
    _attach_market_service(test_app)

    response = await async_client.get(
        "/api/v1/dashboard/market-trend/BTCUSDT?interval=1h&limit=5",
        headers=auth_headers,
    )

    assert response.status_code == 200
    data = response.json()
    assert data["state"] == "available"
    assert data["ticker"]["symbol"] == "BTCUSDT"
    assert data["ticker"]["price"] == "50000.00"
    assert data["candles"][0]["close"] == "50000.00"
    assert set(data["unsupported"]) == {"ai_prediction", "news", "sentiment", "ml"}
    assert {item["state"] for item in data["unsupported"].values()} == {"unavailable"}


@pytest.mark.asyncio
async def test_recent_activity_returns_current_user_sandbox_orders_only(
    async_client,
    auth_headers,
    fake_order_repo,
):
    await fake_order_repo.create_sandbox_order(
        user_id=USER_A_ID,
        credential_id=None,
        order_payload={
            "exchange": "binance_testnet",
            "symbol": "BTCUSDT",
            "side": "BUY",
            "quantity": "0.001",
            "mode": "testnet",
            "order_type": "market",
            "price": "50000.00",
            "status": "FILLED",
            "exchange_order_id": "12345",
            "idempotency_key": "dash-owner-1",
            "metadata": {"source": "binance_testnet", "account_mode": "sandbox"},
            "source": "binance_testnet",
            "account_mode": "sandbox",
            "orig_qty": "0.001",
            "executed_qty": "0.001",
            "cumulative_quote_qty": "50.00",
        },
        fills=[],
        events=[],
    )
    await fake_order_repo.create_sandbox_order(
        user_id=USER_B_ID,
        credential_id=None,
        order_payload={
            "exchange": "binance_testnet",
            "symbol": "ETHUSDT",
            "side": "SELL",
            "quantity": "0.01",
            "mode": "testnet",
            "order_type": "market",
            "price": "2500.00",
            "status": "FILLED",
            "exchange_order_id": "67890",
            "idempotency_key": "dash-other-1",
            "metadata": {"source": "binance_testnet", "account_mode": "sandbox"},
            "source": "binance_testnet",
            "account_mode": "sandbox",
            "orig_qty": "0.01",
            "executed_qty": "0.01",
            "cumulative_quote_qty": "25.00",
        },
        fills=[],
        events=[],
    )

    response = await async_client.get(
        "/api/v1/dashboard/recent-activity?limit=5",
        headers=auth_headers,
    )

    assert response.status_code == 200
    data = response.json()
    assert data["state"] == "available"
    assert data["source"] == "binance_testnet"
    assert data["account_mode"] == "sandbox"
    assert [order["client_order_id"] for order in data["orders"]] == [
        "dash-owner-1"
    ]
    assert "dash-other-1" not in str(data)
    assert "live" not in str(data).lower()


@pytest.mark.asyncio
async def test_bot_status_is_in_memory_simulation_and_owner_scoped(
    async_client,
    auth_headers,
    auth_headers_b,
):
    await _create_trailing(async_client, auth_headers, "BTCUSDT")
    await _create_trailing(async_client, auth_headers_b, "ETHUSDT")

    response = await async_client.get(
        "/api/v1/dashboard/bot-status",
        headers=auth_headers,
    )

    assert response.status_code == 200
    data = response.json()
    assert data["source"] == "simulation_store"
    assert data["mode"] == "in_memory_simulation"
    assert data["durable"] is False
    assert data["total_simulations"] == 1
    assert data["by_status"]["running"] == 1


@pytest.mark.asyncio
async def test_alerts_are_simulation_system_alerts_only_and_owner_scoped(
    async_client,
    auth_headers,
    auth_headers_b,
):
    owner_alert = await _create_alert(async_client, auth_headers, "BTCUSDT")
    other_alert = await _create_alert(async_client, auth_headers_b, "ETHUSDT")

    response = await async_client.get(
        "/api/v1/dashboard/alerts",
        headers=auth_headers,
    )

    assert response.status_code == 200
    data = response.json()
    assert data["scope"] == "simulation_system_alerts"
    assert data["durable"] is False
    assert data["alerts"][0]["alert_id"] == owner_alert["alert_id"]
    assert other_alert["alert_id"] not in str(data)


@pytest.mark.asyncio
async def test_backend_status_and_dashboard_responses_do_not_expose_secrets(
    async_client,
    auth_headers,
):
    response = await async_client.get(
        "/api/v1/dashboard/status",
        headers=auth_headers,
    )

    assert response.status_code == 200
    data = response.json()
    assert data["state"] in {"connected", "degraded", "unavailable"}
    assert {item["name"] for item in data["components"]} >= {
        "backend",
        "market_data_service",
        "sandbox_order_service",
    }
    text = str(data).lower()
    forbidden = (
        "api_key",
        "secret_key",
        "access_token",
        "refresh_token",
        "service_role",
        "credential",
    )
    assert all(value not in text for value in forbidden)


@pytest.mark.asyncio
async def test_get_news_route(async_client, auth_headers, test_app):
    test_app.state.news_service = FakeNewsService()
    response = await async_client.get(
        "/api/v1/dashboard/news?limit=5",
        headers=auth_headers,
    )
    assert response.status_code == 200
    data = response.json()
    assert data["state"] in {"available", "empty"}
    assert isinstance(data["articles"], list)


def test_openapi_includes_dashboard_contracts(test_app):
    schema = test_app.openapi()
    paths = schema["paths"]
    expected = {
        "/api/v1/dashboard/portfolio",
        "/api/v1/dashboard/portfolio/history",
        "/api/v1/dashboard/market-trend/{symbol}",
        "/api/v1/dashboard/bot-status",
        "/api/v1/dashboard/alerts",
        "/api/v1/dashboard/recent-activity",
        "/api/v1/dashboard/status",
        "/api/v1/dashboard/news",
    }
    assert expected.issubset(paths)
    components = schema["components"]["schemas"]
    assert "DashboardPortfolioResponse" in components
    assert "DashboardMarketTrendResponse" in components
    assert "DashboardRecentActivityResponse" in components
