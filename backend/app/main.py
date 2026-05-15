from __future__ import annotations

import logging

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.routes import agent_outputs, agent_results, credentials, llm_usage, market_data, monitor_tutor, orders, profiles, smart_orders, websocket
from app.core.config import get_settings


def create_app() -> FastAPI:
    settings = get_settings()
    logging.basicConfig(level=logging.INFO)
    app = FastAPI(title=settings.app_name)
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    @app.get("/health", tags=["health"])
    def health_check() -> dict[str, str]:
        return {"status": "ok", "environment": settings.environment}

    app.include_router(profiles.router, prefix=settings.api_prefix)
    app.include_router(credentials.router, prefix=settings.api_prefix)
    app.include_router(market_data.router, prefix=settings.api_prefix)
    app.include_router(agent_results.router, prefix=settings.api_prefix)
    app.include_router(agent_outputs.router, prefix=settings.api_prefix)
    app.include_router(monitor_tutor.router, prefix=settings.api_prefix)
    app.include_router(smart_orders.router, prefix=settings.api_prefix)
    app.include_router(orders.router, prefix=settings.api_prefix)
    app.include_router(llm_usage.router, prefix=settings.api_prefix)
    app.include_router(websocket.router)
    return app


app = create_app()
