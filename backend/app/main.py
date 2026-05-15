from __future__ import annotations

from fastapi import FastAPI

from app.api.routes import agent_results, credentials, market_data, profiles
from app.core.config import get_settings


def create_app() -> FastAPI:
    settings = get_settings()
    app = FastAPI(title=settings.app_name)

    @app.get("/health", tags=["health"])
    def health_check() -> dict[str, str]:
        return {"status": "ok", "environment": settings.environment}

    app.include_router(profiles.router, prefix=settings.api_prefix)
    app.include_router(credentials.router, prefix=settings.api_prefix)
    app.include_router(market_data.router, prefix=settings.api_prefix)
    app.include_router(agent_results.router, prefix=settings.api_prefix)
    return app


app = create_app()
