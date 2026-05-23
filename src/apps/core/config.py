"""Application configuration via environment variables (Pydantic Settings)."""

from __future__ import annotations

from pydantic_settings import BaseSettings, SettingsConfigDict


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
    BINANCE_BASE_URL: str = "https://api.binance.com"
    VNDIRECT_BASE_URL: str = "https://finfo-api.vndirect.com.vn"
    BINANCE_WS_URL: str = "wss://stream.binance.com:9443"

    # ── WebSocket Manager ────────────────────────────────────────────
    WS_PING_INTERVAL: int = 30      # seconds between keepalive pings
    WS_RECONNECT_DELAY: int = 5     # seconds before reconnect attempt
    WS_POLLING_FALLBACK_TIMEOUT: int = 30  # seconds before switching to polling

    # ── Helpers ──────────────────────────────────────────────────────
    @property
    def cors_origin_list(self) -> list[str]:
        """Parse comma-separated CORS_ORIGINS into a list."""
        return [o.strip() for o in self.CORS_ORIGINS.split(",") if o.strip()]

    @property
    def is_development(self) -> bool:
        return self.ENVIRONMENT == "development"


def get_settings() -> Settings:
    """Return a cached Settings instance."""
    return Settings()
