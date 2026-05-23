"""FastAPI application factory for the TradingClaw backend."""

from __future__ import annotations

import logging

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from src.apps.api.routes.agent_results import router as agent_results_router
from src.apps.api.routes.credentials import router as credentials_router
from src.apps.api.routes.health import router as health_router
from src.apps.api.routes.profiles import router as profiles_router
from src.apps.core.config import get_settings

logger = logging.getLogger(__name__)


def create_app() -> FastAPI:
    """Build and return the FastAPI application instance."""
    settings = get_settings()

    application = FastAPI(
        title=settings.APP_NAME,
        version="0.1.0",
        docs_url="/docs",
        redoc_url="/redoc",
    )

    # ── CORS ─────────────────────────────────────────────────────────
    application.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origin_list,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    # ── Routers ──────────────────────────────────────────────────────
    application.include_router(health_router)
    application.include_router(profiles_router, prefix=settings.API_PREFIX)
    application.include_router(credentials_router, prefix=settings.API_PREFIX)
    application.include_router(agent_results_router, prefix=settings.API_PREFIX)

    logger.info(
        "TradingClaw backend started — env=%s, live_trading=%s",
        settings.ENVIRONMENT,
        settings.LIVE_TRADING_ENABLED,
    )

    return application


app = create_app()
