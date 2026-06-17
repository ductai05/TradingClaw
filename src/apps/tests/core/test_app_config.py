"""Tests for app config and route registration."""

from src.apps.core.config import Settings


def test_cors_origins_single_origin():
    settings = Settings(CORS_ORIGINS="http://localhost:5173")
    assert settings.cors_origin_list == ["http://localhost:5173"]


def test_cors_origins_multiple_origins_trimmed():
    settings = Settings(
        CORS_ORIGINS="http://localhost:5173, https://app.example.com, ",
    )
    assert settings.cors_origin_list == [
        "http://localhost:5173",
        "https://app.example.com",
    ]


def test_live_trading_disabled_by_default():
    assert Settings.model_fields["LIVE_TRADING_ENABLED"].default is False


def test_ml_gateway_config_is_server_side_and_disabled_by_default():
    assert Settings.model_fields["ML_SERVICE_BASE_URL"].default == ""
    assert Settings.model_fields["ML_SERVICE_API_KEY"].default == ""
    assert Settings.model_fields["ML_SERVICE_TIMEOUT_SECONDS"].default == 10.0


def test_openapi_includes_backend_rest_routes(test_app):
    paths = test_app.openapi()["paths"]
    expected = {
        "/health",
        "/api/v1/profiles/me",
        "/api/v1/credentials",
        "/api/v1/credentials/{exchange_name}",
        "/api/v1/agent-results",
        "/api/v1/agent-results/me",
        "/api/v1/market-data/{provider}/assets",
        "/api/v1/market-data/{provider}/ticker/{symbol}",
        "/api/v1/market-data/{provider}/ohlcv/{symbol}",
    }
    assert expected.issubset(paths)


def test_websocket_route_registered_outside_openapi(test_app):
    ws_paths = {
        route.path
        for route in test_app.router.routes
        if hasattr(route, "endpoint") and getattr(route.endpoint, "__name__", None) == "market_websocket"
    }
    assert "/ws/market/{symbol}" in ws_paths
    assert "/ws/market/{symbol}" not in test_app.openapi()["paths"]
