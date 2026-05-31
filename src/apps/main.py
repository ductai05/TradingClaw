"""FastAPI application factory for the TradingClaw backend."""

from __future__ import annotations

import logging
from contextlib import asynccontextmanager

import httpx
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from src.apps.api.routes.agent_results import router as agent_results_router
from src.apps.api.routes.binance_sandbox import router as binance_sandbox_router
from src.apps.api.routes.bots import router as bots_router
from src.apps.api.routes.credentials import router as credentials_router
from src.apps.api.routes.health import router as health_router
from src.apps.api.routes.market_data import router as market_data_router
from src.apps.api.routes.monitor import router as monitor_router
from src.apps.api.routes.profiles import router as profiles_router
from src.apps.api.routes.tutor import router as tutor_router
from src.apps.api.routes.ws_market import router as ws_market_router
from src.apps.core.config import get_settings
from src.apps.external.registry import ConnectorRegistry
from src.apps.services.binance_sandbox_service import BinanceSandboxService
from src.apps.services.market_data_service import MarketDataService
from src.apps.services.simulation_store import SimulationStore
from src.apps.services.websocket_manager import WebSocketManager

logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(application: FastAPI):
    """Startup/shutdown lifecycle for shared resources."""
    settings = get_settings()

    # ── Startup: shared HTTP client + connectors ─────────────────────
    http_client = httpx.AsyncClient(timeout=httpx.Timeout(30.0))

    registry = ConnectorRegistry()

    application.state.registry = registry
    application.state.binance_sandbox_service = BinanceSandboxService(
        settings=settings,
    )
    application.state.market_data_service = MarketDataService(
        registry,
        binance_sandbox_service=application.state.binance_sandbox_service,
    )
    application.state.ws_manager = WebSocketManager(settings)
    application.state.simulation_store = SimulationStore()

    logger.info("Phase 3A: connectors, WS manager, and simulation store ready")

    yield

    # ── Shutdown: close shared HTTP client ───────────────────────────
    await http_client.aclose()
    logger.info("Phase 2: shared HTTP client closed")


def create_app() -> FastAPI:
    """Build and return the FastAPI application instance."""
    settings = get_settings()

    application = FastAPI(
        title=settings.APP_NAME,
        version="0.3.0",
        docs_url="/docs",
        redoc_url="/redoc",
        lifespan=lifespan,
    )

    # ── CORS ─────────────────────────────────────────────────────────
    application.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origin_list,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    # ── Phase 1 Routers ──────────────────────────────────────────────
    application.include_router(health_router)
    application.include_router(profiles_router, prefix=settings.API_PREFIX)
    application.include_router(credentials_router, prefix=settings.API_PREFIX)
    application.include_router(agent_results_router, prefix=settings.API_PREFIX)
    application.include_router(binance_sandbox_router, prefix=settings.API_PREFIX)

    # ── Phase 2 Routers ──────────────────────────────────────────────
    application.include_router(market_data_router, prefix=settings.API_PREFIX)
    application.include_router(ws_market_router)

    # Phase 3A routers: in-memory simulation and deterministic agent APIs.
    application.include_router(bots_router, prefix=settings.API_PREFIX)
    application.include_router(monitor_router, prefix=settings.API_PREFIX)
    application.include_router(tutor_router, prefix=settings.API_PREFIX)

    logger.info(
        "TradingClaw backend started — env=%s, live_trading=%s",
        settings.ENVIRONMENT,
        settings.LIVE_TRADING_ENABLED,
    )

    return application


app = create_app()
