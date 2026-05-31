"""Safety tests for Binance sandbox configuration."""

from __future__ import annotations

from pathlib import Path

import pytest

from src.apps.core.config import Settings, validate_binance_testnet_url


def test_binance_testnet_defaults_are_safe():
    assert Settings.model_fields["LIVE_TRADING_ENABLED"].default is False
    assert Settings.model_fields["BINANCE_USE_TESTNET"].default is True
    assert (
        Settings.model_fields["BINANCE_TESTNET_BASE_URL"].default
        == "https://testnet.binance.vision"
    )


def test_validate_binance_testnet_url_accepts_exact_origin():
    assert (
        validate_binance_testnet_url("https://testnet.binance.vision")
        == "https://testnet.binance.vision"
    )


@pytest.mark.parametrize(
    "base_url",
    [
        "",
        "http://testnet.binance.vision",
        "https://api.binance.com",
        "https://stream.binance.com:9443",
        "https://finfo-api.vndirect.com.vn",
        "https://testnet.binance.vision/api",
    ],
)
def test_validate_binance_testnet_url_rejects_unsafe_hosts(base_url):
    with pytest.raises(ValueError):
        validate_binance_testnet_url(base_url)


def test_settings_helper_rejects_unsafe_override():
    settings = Settings(BINANCE_TESTNET_BASE_URL="https://api.binance.com")
    with pytest.raises(ValueError):
        settings.validate_binance_testnet_url()


def test_no_forbidden_backend_roots_in_feature_code():
    root = Path("src/apps")
    text = "\n".join(path.as_posix() for path in root.rglob("*.py"))
    assert "backend/app" not in text
    assert "backend/migrations" not in text
