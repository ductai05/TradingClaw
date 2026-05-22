from __future__ import annotations

from functools import lru_cache

from pydantic import Field, computed_field, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    app_name: str = "TradingClaw Backend"
    environment: str = "development"
    api_prefix: str = "/api/v1"
    request_timeout_seconds: float = Field(default=10.0, gt=0)
    cors_origins: list[str] = ["http://localhost:3000", "http://localhost:5173"]

    supabase_url: str = ""
    supabase_service_role_key: str = ""
    supabase_jwt_secret: str | None = None
    supabase_jwt_audience: str = "authenticated"
    supabase_jwt_issuer: str | None = None

    credential_encryption_key: str | None = None
    agent_ingest_api_key: str | None = None
    live_trading_enabled: bool = False
    monthly_llm_budget_usd: float = 25.0

    binance_base_url: str = "https://api.binance.com"
    vndirect_base_url: str = "https://finfo-api.vndirect.com.vn"

    model_config = SettingsConfigDict(
        env_file=(".env", "backend/.env"),
        env_file_encoding="utf-8",
        extra="ignore",
        case_sensitive=False,
    )

    @field_validator("cors_origins", mode="before")
    @classmethod
    def parse_cors_origins(cls, value: str | list[str]) -> list[str]:
        if isinstance(value, str):
            return [item.strip() for item in value.split(",") if item.strip()]
        return value

    @computed_field  # type: ignore[prop-decorator]
    @property
    def jwt_issuer(self) -> str | None:
        if self.supabase_jwt_issuer:
            return self.supabase_jwt_issuer.rstrip("/")
        if self.supabase_url:
            return f"{self.supabase_url.rstrip('/')}/auth/v1"
        return None

    @computed_field  # type: ignore[prop-decorator]
    @property
    def supabase_jwks_url(self) -> str | None:
        if not self.supabase_url:
            return None
        return f"{self.supabase_url.rstrip('/')}/auth/v1/.well-known/jwks.json"

    @property
    def is_development(self) -> bool:
        return self.environment.lower() in {"dev", "development", "local", "test"}


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    return Settings()
