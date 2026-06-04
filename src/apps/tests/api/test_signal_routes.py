"""Route and OpenAPI tests for AI signal endpoints."""

from __future__ import annotations

from decimal import Decimal

import pytest

from src.apps.schemas.signals import OrderPreviewRequest
from src.apps.tests.services.test_kronos_signal_service import forecast


def seed_signal(app, user_id):
    return app.state.kronos_signal_service.generate_from_forecast(
        forecast(),
        user_id=user_id,
    )


@pytest.mark.asyncio
async def test_get_signals(async_client, auth_headers, test_app):
    seed_signal(test_app, "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa")

    response = await async_client.get(
        "/api/v1/signals",
        params={"asset_symbol": "BTCUSDT", "limit": 5},
        headers=auth_headers,
    )

    assert response.status_code == 200
    data = response.json()
    assert data["total"] == 1
    assert data["items"][0]["direction"] == "BUY"


@pytest.mark.asyncio
async def test_get_signal_explanation(async_client, auth_headers, test_app):
    signal = seed_signal(test_app, "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa")

    response = await async_client.get(
        f"/api/v1/signals/{signal.id}/explanation",
        headers=auth_headers,
    )

    assert response.status_code == 200
    assert response.json()["language"] == "vi"


@pytest.mark.asyncio
async def test_post_order_preview(async_client, auth_headers, test_app):
    signal = seed_signal(test_app, "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa")

    response = await async_client.post(
        f"/api/v1/signals/{signal.id}/order-preview",
        json=OrderPreviewRequest(quantity=Decimal("0.01")).model_dump(mode="json"),
        headers=auth_headers,
    )

    assert response.status_code == 200
    assert response.json()["mode"] == "sandbox"


@pytest.mark.asyncio
async def test_signals_openapi_contains_contracts(async_client):
    response = await async_client.get("/openapi.json")

    assert response.status_code == 200
    paths = response.json()["paths"]
    assert "/api/v1/signals" in paths
    assert "/api/v1/signals/{signal_id}/explanation" in paths
    assert "/api/v1/signals/{signal_id}/order-preview" in paths
