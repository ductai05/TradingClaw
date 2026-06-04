"""FastAPI application factory for the TradingClaw backend."""

from __future__ import annotations

import logging
from contextlib import asynccontextmanager
from datetime import datetime, timezone
from decimal import Decimal
from uuid import uuid4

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
from src.apps.api.routes.news import router as news_router
from src.apps.api.routes.profiles import router as profiles_router
from src.apps.api.routes.signals import router as signals_router
from src.apps.api.routes.tutor import router as tutor_router
from src.apps.api.routes.ws_market import router as ws_market_router
from src.apps.core.config import get_settings
from src.apps.external.kronos_client import KronosForecast
from src.apps.external.binance_client import BinanceClient
from src.apps.external.registry import ConnectorRegistry
from src.apps.middleware.llm_usage_logging import LLMUsageLoggingMiddleware
from src.apps.schemas.news import NewsItem, NewsSource
from src.apps.services.binance_sandbox_service import BinanceSandboxService
from src.apps.services.bot_tick_evaluator import BotTickEvaluator
from src.apps.services.kronos_signal_service import KronosSignalService
from src.apps.services.market_data_service import MarketDataService
from src.apps.services.news_crawler_service import NewsCrawlerService
from src.apps.services.news_dedup_service import NewsDedupService
from src.apps.services.news_scheduler_service import NewsSchedulerService
from src.apps.services.news_summary_service import NewsSummaryService
from src.apps.services.signal_explainer_service import SignalExplainerService
from src.apps.services.signal_order_service import SignalOrderService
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
    application.state.simulation_store = SimulationStore()
    application.state.kronos_signal_service = KronosSignalService()
    application.state.signal_explainer_service = SignalExplainerService()
    application.state.signal_order_service = SignalOrderService(
        application.state.kronos_signal_service,
        settings,
    )
    application.state.news_crawler_service = NewsCrawlerService()
    application.state.news_dedup_service = NewsDedupService()
    application.state.news_summary_service = NewsSummaryService()
    application.state.news_scheduler_service = NewsSchedulerService(
        application.state.news_crawler_service,
        application.state.news_dedup_service,
        application.state.news_summary_service,
    )
    _seed_development_ai_demo_data(application, settings)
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

    yield

    application.state.ws_manager.remove_tick_listener(
        application.state.bot_tick_evaluator.enqueue_tick
    )
    await application.state.bot_tick_evaluator.stop()
    await http_client.aclose()
    logger.info("Backend shared services closed")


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
    application.include_router(signals_router, prefix=settings.API_PREFIX)
    application.include_router(news_router, prefix=settings.API_PREFIX)

    logger.info(
        "TradingClaw backend started, env=%s, live_trading=%s",
        settings.ENVIRONMENT,
        settings.LIVE_TRADING_ENABLED,
    )

    return application


def _seed_development_ai_demo_data(application: FastAPI, settings) -> None:
    """Provide visible Dashboard AI data until real pipelines are configured."""
    if not settings.is_development or not settings.AI_DEMO_DATA_ENABLED:
        return

    now = datetime.now(timezone.utc)
    signal = application.state.kronos_signal_service.generate_from_forecast(
        KronosForecast(
            asset_symbol="BTCUSDT",
            timeframe="1h",
            current_price=Decimal("81700"),
            forecast_price=Decimal("84250"),
            confidence_score=Decimal("0.82"),
            forecasted_at=now,
            features={
                "rsi_14_oversold_rebound": Decimal("0.43"),
                "volume_spike_4h": Decimal("0.31"),
                "macd_bullish_cross": Decimal("0.26"),
                "news_sentiment_positive": Decimal("0.19"),
            },
        )
    )
    application.state.signal_explainer_service.build_explanation(
        signal,
        llm_text=(
            "Tín hiệu BUY cho BTCUSDT được hỗ trợ bởi RSI phục hồi sau vùng quá bán, "
            "khối lượng giao dịch tăng trong 4 giờ gần nhất và tâm lý tin tức đang tích cực."
        ),
    )

    news_items = [
        NewsItem(
            id=uuid4(),
            source=NewsSource.REUTERS,
            headline="Bitcoin ETF inflows rise as traders return to risk assets",
            body_text="Dòng vốn ETF Bitcoin tăng trở lại khi nhà đầu tư quay về nhóm tài sản rủi ro.",
            crawled_at=now,
            fact_score=Decimal("0.92"),
            sentiment_score=Decimal("0.46"),
            importance_score=Decimal("0.94"),
        ),
        NewsItem(
            id=uuid4(),
            source=NewsSource.VIETSTOCK,
            headline="Thanh khoản thị trường crypto tăng trong phiên châu Á",
            body_text="Khối lượng giao dịch tăng tại nhiều sàn lớn, hỗ trợ xu hướng phục hồi ngắn hạn.",
            crawled_at=now,
            fact_score=Decimal("0.84"),
            sentiment_score=Decimal("0.28"),
            importance_score=Decimal("0.82"),
        ),
        NewsItem(
            id=uuid4(),
            source=NewsSource.REDDIT,
            headline="Retail traders discuss caution after sharp weekend rally",
            body_text="Một số nhà giao dịch cá nhân vẫn thận trọng sau nhịp tăng nhanh cuối tuần.",
            crawled_at=now,
            fact_score=Decimal("0.63"),
            sentiment_score=Decimal("-0.22"),
            importance_score=Decimal("0.71"),
        ),
    ]
    clusters = application.state.news_dedup_service.cluster(news_items)
    application.state.news_summary_service.create_summary(clusters)
    logger.info("Seeded development AI demo data for Dashboard")


app = create_app()
