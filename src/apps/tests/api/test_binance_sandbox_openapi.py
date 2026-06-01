"""OpenAPI and collection contract tests for Binance sandbox."""

from __future__ import annotations

import re
from pathlib import Path


def test_openapi_includes_binance_sandbox_endpoints(test_app):
    schema = test_app.openapi()
    paths = schema["paths"]
    assert "/api/v1/candles" in paths
    assert "/api/v1/balances" in paths
    assert "/api/v1/orders" in paths

    assert paths["/api/v1/candles"]["get"]["summary"] == "Get Binance Testnet candles"
    assert "Testnet only" in paths["/api/v1/candles"]["get"]["description"]
    assert "security" in paths["/api/v1/balances"]["get"]
    assert "security" in paths["/api/v1/orders"]["post"]


def test_openapi_documents_request_response_and_error_models(test_app):
    schema = test_app.openapi()
    components = schema["components"]["schemas"]
    for name in (
        "CandleResponse",
        "Candle",
        "BalanceResponse",
        "BalanceItem",
        "SandboxOrderRequest",
        "SandboxOrder",
        "OrderFill",
        "ApiError",
    ):
        assert name in components

    order = schema["paths"]["/api/v1/orders"]["post"]
    assert "requestBody" in order
    assert "201" in order["responses"]
    assert "503" in order["responses"]


def test_openapi_documents_bot_sandbox_execution_schemas(test_app):
    schema = test_app.openapi()
    components = schema["components"]["schemas"]
    assert "SandboxExecutionIntent" in components
    assert "OrderExecution" in components

    create = schema["paths"]["/api/v1/bots/simulations"]["post"]
    body_ref = create["requestBody"]["content"]["application/json"]["schema"]["$ref"]
    assert body_ref.endswith("/SimulationCreate")
    simulation_schema = components["SimulationCreate"]
    assert "execution_intent" in simulation_schema["properties"]


def test_openapi_documents_legacy_provider_rejection(test_app):
    schema = test_app.openapi()
    market_paths = [
        "/api/v1/market-data/{provider}/assets",
        "/api/v1/market-data/{provider}/ticker/{symbol}",
        "/api/v1/market-data/{provider}/ohlcv/{symbol}",
    ]
    credential_paths = [
        "/api/v1/credentials/{exchange_name}",
        "/api/v1/credentials/{exchange_name}/verify",
    ]
    for path in market_paths:
        for method in schema["paths"][path].values():
            assert "400" in method["responses"]
    for path in credential_paths:
        for method in schema["paths"][path].values():
            assert "400" in method["responses"]


def test_openapi_documents_supported_intervals(test_app):
    params = test_app.openapi()["paths"]["/api/v1/candles"]["get"]["parameters"]
    interval = next(param for param in params if param["name"] == "interval")
    assert "1h" in interval["schema"]["enum"]
    assert "1M" in interval["schema"]["enum"]


def test_bruno_collection_files_use_local_variables_and_no_secrets():
    base = Path("bruno/TradingClaw API")
    files = [
        base / "environments/local.bru",
        base / "02_Auth/Supabase Login.bru",
        base / "05_Binance_Sandbox/Get Candles.bru",
        base / "05_Binance_Sandbox/Get Balances.bru",
        base / "05_Binance_Sandbox/Post Market Order.bru",
        base / "05_Binance_Sandbox/Post Limit Order.bru",
        base / "05_Binance_Sandbox/Unsupported Symbol Rejected.bru",
    ]
    for path in files:
        assert path.exists(), path
    text = "\n".join(path.read_text(encoding="utf-8") for path in files)
    assert "{{base_url}}" in text
    assert "{{api_prefix}}" in text
    assert "/candles" in text
    assert "/balances" in text
    assert "/orders" in text
    assert "VNM" in (
        base / "05_Binance_Sandbox/Unsupported Symbol Rejected.bru"
    ).read_text(encoding="utf-8")
    assert not re.search(
        r"(?i)(api[_-]?key|secret[_-]?key|jwt|token)\s*[:=]\s*['\"]?[A-Za-z0-9_-]{24,}",
        text,
    )
