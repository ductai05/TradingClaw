"""Bot-triggered sandbox order execution tests."""

from __future__ import annotations

from datetime import datetime, timezone
from pathlib import Path

import pytest

from src.apps.schemas.binance_sandbox import (
    OrderSide,
    SandboxOrder,
    SandboxOrderRequest,
    SandboxOrderType,
)
from src.apps.schemas.bot_engine import (
    OrderExecutionStatus,
    SimulationCreate,
    SimulationType,
    TickInput,
)
from src.apps.services.binance_sandbox_service import (
    SandboxAccountNotConfigured,
    SandboxProviderUnavailable,
)
from src.apps.services.simulation_store import SimulationStore
from src.apps.tests.conftest import USER_A_ID


class RecordingSandboxService:
    def __init__(self) -> None:
        self.requests: list[SandboxOrderRequest] = []

    async def create_sandbox_order(self, user_id, request: SandboxOrderRequest):
        self.requests.append(request)
        return SandboxOrder(
            order_id="sandbox-1",
            client_order_id=request.client_order_id,
            symbol=request.symbol,
            side=request.side,
            type=request.type,
            status="FILLED",
            price=request.price or "0",
            orig_qty=request.quantity or "0",
            executed_qty=request.quantity or "0",
            cumulative_quote_qty=request.quote_order_qty or "0",
            fills=[],
            virtual_balance_impact={"mode": "sandbox"},
            created_at=datetime(2026, 6, 1, tzinfo=timezone.utc),
        )


class MissingCredentialSandboxService:
    async def create_sandbox_order(self, user_id, request: SandboxOrderRequest):
        raise SandboxAccountNotConfigured("Binance Testnet credential is not configured")


class FailingSandboxService:
    async def create_sandbox_order(self, user_id, request: SandboxOrderRequest):
        raise SandboxProviderUnavailable("Binance Testnet is unavailable")


def _tick(price: str, seconds: int, symbol: str = "BTCUSDT") -> TickInput:
    return TickInput(
        symbol=symbol,
        price=price,
        timestamp=datetime(2026, 6, 1, 0, 0, seconds, tzinfo=timezone.utc),
    )


def _trailing_with_market_execution() -> SimulationCreate:
    return SimulationCreate(
        simulation_type=SimulationType.TRAILING_STOP,
        symbol="BTCUSDT",
        config={"entry_price": "50000.00", "trailing_distance": "2000.00"},
        execution_intent={
            "enabled": True,
            "side": OrderSide.SELL,
            "type": SandboxOrderType.MARKET,
            "quantity": "0.001",
        },
    )


def _oco_with_limit_execution() -> SimulationCreate:
    return SimulationCreate(
        simulation_type=SimulationType.OCO,
        symbol="BTCUSDT",
        config={
            "entry_price": "50000.00",
            "take_profit_price": "55000.00",
            "stop_loss_price": "48000.00",
        },
        execution_intent={
            "enabled": True,
            "side": OrderSide.SELL,
            "type": SandboxOrderType.LIMIT,
            "quantity": "0.001",
            "price": "55000.00",
            "time_in_force": "GTC",
        },
    )


@pytest.mark.asyncio
async def test_trailing_stop_trigger_submits_one_sandbox_market_order():
    store = SimulationStore()
    service = RecordingSandboxService()
    sim = store.create(USER_A_ID, _trailing_with_market_execution())
    await store.process_tick_with_execution(
        USER_A_ID,
        sim.simulation_id,
        _tick("53000.00", 1),
        service,
    )
    result = await store.process_tick_with_execution(
        USER_A_ID,
        sim.simulation_id,
        _tick("50900.00", 2),
        service,
    )
    replay = await store.process_tick_with_execution(
        USER_A_ID,
        sim.simulation_id,
        _tick("50800.00", 3),
        service,
    )

    assert result.order_execution.status == OrderExecutionStatus.SUBMITTED
    assert result.order_execution.sandbox_order_id == "sandbox-1"
    assert replay.tick_processed is False
    assert len(service.requests) == 1
    assert service.requests[0].type == SandboxOrderType.MARKET


@pytest.mark.asyncio
async def test_oco_take_profit_submits_sandbox_limit_order():
    store = SimulationStore()
    service = RecordingSandboxService()
    sim = store.create(USER_A_ID, _oco_with_limit_execution())
    result = await store.process_tick_with_execution(
        USER_A_ID,
        sim.simulation_id,
        _tick("55100.00", 1),
        service,
    )

    assert result.order_execution.status == OrderExecutionStatus.SUBMITTED
    assert result.order_execution.triggered_leg == "take_profit"
    assert service.requests[0].type == SandboxOrderType.LIMIT
    assert service.requests[0].price == "55000.00"


@pytest.mark.asyncio
async def test_missing_credentials_block_sandbox_execution_without_losing_trigger():
    store = SimulationStore()
    sim = store.create(USER_A_ID, _trailing_with_market_execution())
    await store.process_tick_with_execution(
        USER_A_ID,
        sim.simulation_id,
        _tick("53000.00", 1),
        MissingCredentialSandboxService(),
    )
    result = await store.process_tick_with_execution(
        USER_A_ID,
        sim.simulation_id,
        _tick("50900.00", 2),
        MissingCredentialSandboxService(),
    )

    assert result.status == "TRIGGERED"
    assert result.order_execution.status == OrderExecutionStatus.BLOCKED
    assert result.order_execution.failure_code == "sandbox_account_not_configured"


@pytest.mark.asyncio
async def test_provider_failure_marks_execution_failed_without_live_fallback():
    store = SimulationStore()
    sim = store.create(USER_A_ID, _trailing_with_market_execution())
    await store.process_tick_with_execution(
        USER_A_ID,
        sim.simulation_id,
        _tick("53000.00", 1),
        FailingSandboxService(),
    )
    result = await store.process_tick_with_execution(
        USER_A_ID,
        sim.simulation_id,
        _tick("50900.00", 2),
        FailingSandboxService(),
    )

    assert result.order_execution.status == OrderExecutionStatus.FAILED
    assert result.order_execution.failure_code == "provider_unavailable"


def test_bot_execution_does_not_import_exchange_clients_or_live_flags():
    paths = [
        Path("src/apps/services/simulation_store.py"),
        Path("src/apps/services/bot_tick_evaluator.py"),
    ]
    text = "\n".join(path.read_text(encoding="utf-8") for path in paths)
    assert "BinanceSandboxClient" not in text
    assert "LIVE_TRADING_ENABLED" not in text
    assert "api.binance.com" not in text


def test_phase3a_does_not_import_llm_dependencies():
    paths = [
        Path("src/apps/services/simulation_store.py"),
        Path("src/apps/services/bot_engine.py"),
        Path("src/apps/services/bot_tick_evaluator.py"),
        Path("src/apps/services/monitor_service.py"),
        Path("src/apps/services/tutor_service.py"),
    ]
    text = "\n".join(path.read_text(encoding="utf-8") for path in paths if path.exists())
    for kw in ["langchain", "langchain_core", "langgraph", "groq", "openai", "openrouter", "LLMProvider", "AgentOrchestrator"]:
        assert kw not in text


def test_phase3a_does_not_import_credential_decryption():
    paths = [
        Path("src/apps/services/simulation_store.py"),
        Path("src/apps/services/bot_engine.py"),
        Path("src/apps/services/bot_tick_evaluator.py"),
        Path("src/apps/services/monitor_service.py"),
        Path("src/apps/services/tutor_service.py"),
    ]
    text = "\n".join(path.read_text(encoding="utf-8") for path in paths if path.exists())
    for kw in ["decrypt", "get_decrypted_credential", "CredentialService"]:
        assert kw not in text


def test_phase3a_does_not_add_db_migrations():
    db_dir = Path("src/db")
    if not db_dir.exists():
        return
    for sql_file in db_dir.glob("**/*.sql"):
        # 001/002 are the base schema. 009 is the Backtest feature (a separate,
        # isolated agent — arch §5.1/§5.4); its strategy_type values legitimately
        # include 'trailing_stop'/'oco' and are unrelated to Phase 3A bot sims.
        if sql_file.name in (
            "001_backend_tables.sql",
            "002_v1_schema.sql",
            "009_backtest_results.sql",
        ):
            continue
        content = sql_file.read_text(encoding="utf-8").lower()
        name = sql_file.name.lower()
        for kw in ["simulation", "bot_engine", "trailing_stop", "oco", "monitor_service", "tutor_service"]:
            assert kw not in name
            assert kw not in content
