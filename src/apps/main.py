"""FastAPI application factory for the TradingClaw backend."""

from __future__ import annotations

import asyncio
import logging
from contextlib import asynccontextmanager

import httpx
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from src.apps.api.routes.agent_results import router as agent_results_router
from src.apps.api.routes.backtest import router as backtest_router
from src.apps.api.routes.binance_sandbox import router as binance_sandbox_router
from src.apps.api.routes.bots import router as bots_router
from src.apps.api.routes.credentials import router as credentials_router
from src.apps.api.routes.dashboard import router as dashboard_router
from src.apps.api.routes.health import router as health_router
from src.apps.api.routes.market_data import router as market_data_router
from src.apps.api.routes.ml import router as ml_router
from src.apps.api.routes.monitor import router as monitor_router
from src.apps.api.routes.profiles import router as profiles_router
from src.apps.api.routes.psychology import router as psychology_router
from src.apps.api.routes.tutor import router as tutor_router
from src.apps.api.routes.ws_market import router as ws_market_router
from src.apps.core.config import Settings, get_settings
from src.apps.external.binance_client import BinanceClient
from src.apps.external.registry import ConnectorRegistry
from src.apps.middleware.llm_usage_logging import LLMUsageLoggingMiddleware
from src.apps.repositories.news_repository import NewsRepository
from src.apps.services.binance_sandbox_service import BinanceSandboxService
from src.apps.services.bot_tick_evaluator import BotTickEvaluator
from src.apps.services.market_data_service import MarketDataService
from src.apps.services.ml_client import MLClient
from src.apps.services.news_service import NewsService
from src.apps.services.simulation_store import SimulationStore
from src.apps.services.websocket_manager import WebSocketManager

logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(application: FastAPI):
    """Startup and shutdown lifecycle for shared resources."""
    settings = get_settings()
    http_client = httpx.AsyncClient(timeout=httpx.Timeout(30.0))

    registry = ConnectorRegistry()
    registry.register(
        "binance",
        BinanceClient(http_client=http_client, base_url=settings.BINANCE_BASE_URL),
    )

    application.state.registry = registry
    application.state.binance_sandbox_service = BinanceSandboxService(
        settings=settings,
    )
    application.state.market_data_service = MarketDataService(
        registry,
        binance_sandbox_service=application.state.binance_sandbox_service,
    )
    application.state.ws_manager = WebSocketManager(settings)
    application.state.ml_client = MLClient(settings=settings)
    application.state.simulation_store = SimulationStore()
    application.state.bot_tick_evaluator = BotTickEvaluator(
        store=application.state.simulation_store,
        ws_manager=application.state.ws_manager,
        sandbox_service=application.state.binance_sandbox_service,
    )
    application.state.ws_manager.add_tick_listener(
        application.state.bot_tick_evaluator.enqueue_tick
    )
    await application.state.bot_tick_evaluator.start()

    logger.info("Backend shared services ready")

    # Start background news polling task
    news_polling_task = asyncio.create_task(
        _news_polling_loop(application, settings)
    )

    yield

    # Shutdown: cancel news polling
    news_polling_task.cancel()
    try:
        await news_polling_task
    except asyncio.CancelledError:
        pass

    application.state.ws_manager.remove_tick_listener(
        application.state.bot_tick_evaluator.enqueue_tick
    )
    await application.state.bot_tick_evaluator.stop()
    gemini_client = getattr(application.state, "gemini_llm_client", None)
    if gemini_client is not None:
        await gemini_client.close()
    await application.state.ml_client.close()
    await http_client.aclose()
    logger.info("Backend shared services closed")


async def _news_polling_loop(app: FastAPI, settings: "Settings") -> None:
    """Background task that periodically ingests financial news."""
    from src.apps.dependencies.supabase import get_supabase_client

    interval = settings.NEWS_POLLING_INTERVAL_SECONDS
    logger.info("News polling started (interval=%ds)", interval)

    # Initial delay to let the app fully start
    await asyncio.sleep(10)

    while True:
        try:
            client = get_supabase_client()
            repository = NewsRepository(client)
            ml_client = getattr(app.state, "ml_client", None)
            service = NewsService(repository, ml_client=ml_client, settings=settings)
            count = await service.ingest_news()
            if count:
                logger.info("News polling ingested %d new articles", count)
            else:
                logger.debug("News polling: no new articles")
        except asyncio.CancelledError:
            logger.info("News polling task cancelled")
            raise
        except Exception:
            logger.exception("News polling cycle failed")

        await asyncio.sleep(interval)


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

    application.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origin_list,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )
    application.add_middleware(LLMUsageLoggingMiddleware)

    application.include_router(health_router)
    application.include_router(profiles_router, prefix=settings.API_PREFIX)
    application.include_router(credentials_router, prefix=settings.API_PREFIX)
    application.include_router(agent_results_router, prefix=settings.API_PREFIX)
    application.include_router(binance_sandbox_router, prefix=settings.API_PREFIX)
    application.include_router(market_data_router, prefix=settings.API_PREFIX)
    application.include_router(ws_market_router)
    application.include_router(bots_router, prefix=settings.API_PREFIX)
    application.include_router(monitor_router, prefix=settings.API_PREFIX)
    application.include_router(tutor_router, prefix=settings.API_PREFIX)
    application.include_router(psychology_router, prefix=settings.API_PREFIX)
    application.include_router(dashboard_router, prefix=settings.API_PREFIX)
    application.include_router(ml_router, prefix=settings.API_PREFIX)
    application.include_router(backtest_router, prefix=settings.API_PREFIX)

    logger.info(
        "TradingClaw backend started, env=%s, live_trading=%s",
        settings.ENVIRONMENT,
        settings.LIVE_TRADING_ENABLED,
    )

    return application


app = create_app()
