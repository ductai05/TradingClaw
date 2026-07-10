"""Application configuration via environment variables (Pydantic Settings)."""

from __future__ import annotations

from urllib.parse import urlparse

from pydantic_settings import BaseSettings, SettingsConfigDict


DEFAULT_BINANCE_TESTNET_BASE_URL = "https://testnet.binance.vision"


class Settings(BaseSettings):
    """All backend configuration loaded from environment variables.

    Sensitive values (SUPABASE_SERVICE_ROLE_KEY, CREDENTIAL_ENCRYPTION_KEY, etc.)
    have **no default** — the app will fail fast if they are missing in
    non-development environments.
    """

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    # ── Application ──────────────────────────────────────────────────
    APP_NAME: str = "TradingClaw"
    ENVIRONMENT: str = "development"
    API_PREFIX: str = "/api/v1"
    CORS_ORIGINS: str = "http://localhost:5173"

    # ── Trading Safety ───────────────────────────────────────────────
    LIVE_TRADING_ENABLED: bool = False
    BINANCE_USE_TESTNET: bool = True

    # ── Supabase ─────────────────────────────────────────────────────
    SUPABASE_URL: str = ""
    SUPABASE_SERVICE_ROLE_KEY: str = ""
    SUPABASE_JWT_AUDIENCE: str = "authenticated"
    SUPABASE_JWT_SECRET: str = ""  # optional HS256 fallback
    SUPABASE_JWT_ISSUER: str = ""  # derived from SUPABASE_URL if empty

    # ── Security ─────────────────────────────────────────────────────
    CREDENTIAL_ENCRYPTION_KEY: str = ""
    AGENT_INGEST_API_KEY: str = ""

    # ── Exchange Connectors ──────────────────────────────────────────
    BINANCE_BASE_URL: str = DEFAULT_BINANCE_TESTNET_BASE_URL
    BINANCE_TESTNET_BASE_URL: str = DEFAULT_BINANCE_TESTNET_BASE_URL
    BINANCE_WS_URL: str = "wss://stream.testnet.binance.vision:9443"

    # ── WebSocket Manager ────────────────────────────────────────────
    WS_PING_INTERVAL: int = 30      # seconds between keepalive pings
    WS_RECONNECT_DELAY: int = 5     # seconds before reconnect attempt
    WS_POLLING_FALLBACK_TIMEOUT: int = 30  # seconds before switching to polling

    # LLM usage logging
    LLM_USAGE_LOGGING_ENABLED: bool = True
    LLM_DEFAULT_INPUT_COST_PER_1M: str = "0"
    LLM_DEFAULT_OUTPUT_COST_PER_1M: str = "0"
    GEMINI_API_KEY: str = ""
    GEMINI_API_KEYS: str = ""
    GEMINI_LLM_MODEL: str = "gemini-2.5-flash"
    GEMINI_LLM_TIMEOUT_SECONDS: float = 12.0

    # ML gateway, server-side only. Leave unset to return unavailable states.
    ML_SERVICE_BASE_URL: str = ""
    ML_SERVICE_API_KEY: str = ""
    ML_SERVICE_TIMEOUT_SECONDS: float = 10.0

    # ── News Sources (optional — RSS feeds work without keys) ────────
    GNEWS_API_KEY: str = ""
    CRYPTOPANIC_API_KEY: str = ""
    ALPHA_VANTAGE_API_KEY: str = ""
    TINYFISH_API_KEY: str = ""
    TINYFISH_SEARCH_URL: str = "https://api.search.tinyfish.ai"
    TINYFISH_FETCH_URL: str = "https://api.fetch.tinyfish.ai"
    TINYFISH_NEWS_LANGUAGE: str = "en"
    TINYFISH_NEWS_LOCATION: str = "US"
    TINYFISH_NEWS_RECENCY_MINUTES: int = 1440
    TINYFISH_NEWS_RESULTS_PER_ASSET: int = 5
    TINYFISH_FETCH_TTL_SECONDS: int = 3600
    TINYFISH_FETCH_TIMEOUT_MS: int = 45000

    # ── News Polling ─────────────────────────────────────────────────
    NEWS_POLLING_INTERVAL_SECONDS: int = 300  # 5 minutes
    NEWS_MAX_ARTICLES: int = 1000

    # ── Helpers ──────────────────────────────────────────────────────
    @property
    def cors_origin_list(self) -> list[str]:
        """Parse comma-separated CORS_ORIGINS into a list."""
        return [o.strip() for o in self.CORS_ORIGINS.split(",") if o.strip()]

    @property
    def is_development(self) -> bool:
        return self.ENVIRONMENT == "development"

    def validate_binance_testnet_url(self) -> str:
        """Return the exact Binance Testnet base URL or raise ValueError."""
        return validate_binance_testnet_url(self.BINANCE_TESTNET_BASE_URL)


def validate_binance_testnet_url(base_url: str) -> str:
    """Validate that *base_url* is exactly the Binance Spot Testnet origin."""
    value = (base_url or "").rstrip("/")
    parsed = urlparse(value)
    if (
        parsed.scheme != "https"
        or parsed.netloc != "testnet.binance.vision"
        or parsed.path not in ("", "/")
        or parsed.params
        or parsed.query
        or parsed.fragment
    ):
        raise ValueError(
            "BINANCE_TESTNET_BASE_URL must be https://testnet.binance.vision"
        )
    return DEFAULT_BINANCE_TESTNET_BASE_URL


def get_settings() -> Settings:
    """Return a cached Settings instance."""
    return Settings()
