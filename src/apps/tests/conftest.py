"""Shared test fixtures for fake repositories, test JWT, and async client."""

from __future__ import annotations

import datetime as _dt
from base64 import urlsafe_b64decode, urlsafe_b64encode
from uuid import UUID, uuid4

import jwt
import pytest
import pytest_asyncio
from cryptography.fernet import Fernet
from datetime import datetime, timezone
from httpx import ASGITransport, AsyncClient
from src.apps.schemas.market_data import Asset, OHLCV, Ticker
from src.apps.schemas.market_data import (
    OrderBookLevel,
    OrderBookResponse,
    RecentTrade,
    RecentTradesResponse,
)
from src.apps.external.errors import NotSupported
from src.apps.external.registry import ConnectorRegistry
from src.apps.services.market_data_service import MarketDataService
from src.apps.core.config import Settings
from src.apps.services.profile_service import ProfileService
from src.apps.services.agent_result_service import AgentResultService
from src.apps.services.credential_service import CredentialService
from src.apps.services.simulation_store import SimulationStore
from src.apps.services.binance_sandbox_service import BinanceSandboxService

# ── Test constants ───────────────────────────────────────────────────
TEST_JWT_SECRET = "test-" + "jwt-" + "secret-" + "for-unit-tests-safe"
TEST_SUPABASE_URL = "http://localhost:54321"
TEST_ENCRYPTION_KEY = "unused-test-key"
TEST_AGENT_API_KEY = "test-agent-api-key"
USER_A_ID = UUID("aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa")
USER_B_ID = UUID("bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb")

# Generate a valid Fernet key for tests


FERNET_KEY = Fernet.generate_key().decode()


# ── Fake Repositories ────────────────────────────────────────────────
class FakeProfileRepository:
    """In-memory profile store keyed by user_id."""

    def __init__(self) -> None:
        self._data: dict[str, dict] = {}

    async def get_by_user_id(self, user_id: UUID) -> dict | None:
        return self._data.get(str(user_id))

    async def create(self, user_id: UUID, data: dict) -> dict:
        now = _dt.datetime.now(_dt.timezone.utc).isoformat()
        row = {
            "id": str(uuid4()),
            "user_id": str(user_id),
            "full_name": None,
            "email": None,
            "risk_level": None,
            "investment_goal": None,
            "onboarding_completed": False,
            "user_state": {},
            "created_at": now,
            "updated_at": now,
            **data,
        }
        self._data[str(user_id)] = row
        return row

    async def update(self, user_id: UUID, data: dict) -> dict | None:
        row = self._data.get(str(user_id))
        if not row:
            return None
        row.update(data)
        row["updated_at"] = _dt.datetime.now(_dt.timezone.utc).isoformat()
        return row

    async def delete(self, user_id: UUID) -> bool:
        return self._data.pop(str(user_id), None) is not None


class FakeAgentResultRepository:
    """In-memory agent result store."""

    def __init__(self) -> None:
        self._data: list[dict] = []
        self._seq = 0

    async def create(self, data: dict) -> dict:
        self._seq += 1
        row = {
            "id": str(uuid4()),
            "created_at": _dt.datetime.now(_dt.timezone.utc).isoformat(),
            "_seq": self._seq,
            **data,
        }
        self._data.append(row)
        return row

    async def list_by_user_id(
        self, user_id: UUID, *, limit: int = 50, offset: int = 0
    ) -> list[dict]:
        rows = [r for r in self._data if r["user_id"] == str(user_id)]
        rows.sort(key=lambda r: (r["created_at"], r["_seq"]), reverse=True)
        return rows[offset : offset + limit]


class FakeCredentialRepository:
    """In-memory credential store keyed by (user_id, exchange_name)."""

    def __init__(self) -> None:
        self._data: dict[tuple[str, str], dict] = {}

    async def get_by_user_and_exchange(
        self, user_id: UUID, exchange_name: str
    ) -> dict | None:
        return self._data.get((str(user_id), exchange_name))

    async def list_by_user(self, user_id: UUID) -> list[dict]:
        return [v for k, v in self._data.items() if k[0] == str(user_id)]

    async def upsert(
        self,
        user_id: UUID,
        exchange_name: str,
        encrypted_api_key: str,
        encrypted_secret_key: str,
        key_label: str | None = None,
        metadata: dict | None = None,
    ) -> dict:
        now = _dt.datetime.now(_dt.timezone.utc).isoformat()
        key = (str(user_id), exchange_name)
        existing = self._data.get(key)
        row = {
            "id": existing["id"] if existing else str(uuid4()),
            "user_id": str(user_id),
            "exchange_name": exchange_name,
            "encrypted_api_key": encrypted_api_key,
            "encrypted_secret_key": encrypted_secret_key,
            "key_label": key_label or "",
            "metadata": metadata or {},
            "enabled": True,
            "connection_status": "unknown",
            "last_checked_at": None,
            "last_error_code": None,
            "last_error_message": None,
            "capabilities": {},
            "status_updated_at": None,
            "created_at": existing["created_at"] if existing else now,
            "updated_at": now,
        }
        self._data[key] = row
        return row

    async def update_state(
        self,
        user_id: UUID,
        exchange_name: str,
        *,
        enabled: bool,
        connection_status: str,
        status_updated_at: str,
    ) -> dict | None:
        row = self._data.get((str(user_id), exchange_name))
        if row is None:
            return None
        row.update(
            {
                "enabled": enabled,
                "connection_status": connection_status,
                "status_updated_at": status_updated_at,
                "last_error_code": None if enabled else "credential_disabled",
                "last_error_message": None if enabled else "Credential is disabled.",
                "updated_at": status_updated_at,
            }
        )
        return row

    async def update_validation_status(
        self,
        *,
        user_id: UUID,
        exchange_name: str,
        credential_id: UUID,
        connection_status: str,
        capability: str,
        checked_at: str,
        error_code: str | None,
        message: str | None,
        capabilities: dict,
    ) -> None:
        row = self._data.get((str(user_id), exchange_name))
        if row is None:
            return
        row.update(
            {
                "connection_status": connection_status,
                "last_checked_at": checked_at,
                "last_error_code": error_code,
                "last_error_message": message,
                "capabilities": capabilities,
                "status_updated_at": checked_at,
                "updated_at": checked_at,
            }
        )

    async def delete(self, user_id: UUID, exchange_name: str) -> bool:
        return self._data.pop((str(user_id), exchange_name), None) is not None


class FakeOrderRepository:
    """In-memory sandbox order history store."""

    def __init__(self) -> None:
        self._orders: list[dict] = []
        self._fills: list[dict] = []
        self._events: list[dict] = []
        self._seq = 0

    def _now(self) -> str:
        self._seq += 1
        return (
            _dt.datetime(2026, 6, 7, tzinfo=_dt.timezone.utc)
            + _dt.timedelta(seconds=self._seq)
        ).isoformat()

    @staticmethod
    def _encode_cursor(row: dict) -> str:
        raw_cursor = f"{row['created_at']}|{row['id']}".encode()
        return urlsafe_b64encode(raw_cursor).decode().rstrip("=")

    @staticmethod
    def _decode_cursor(cursor: str | None) -> tuple[str, str | None] | None:
        if not cursor:
            return None
        raw_cursor = cursor
        try:
            padded = cursor + ("=" * (-len(cursor) % 4))
            raw_cursor = urlsafe_b64decode(padded.encode()).decode()
        except Exception:
            raw_cursor = cursor
        if "|" not in raw_cursor:
            return raw_cursor, None
        created_at, row_id = raw_cursor.rsplit("|", 1)
        return created_at, row_id or None

    async def get_by_client_order_id(
        self,
        user_id: UUID,
        client_order_id: str,
    ) -> dict | None:
        for order in self._orders:
            if order["user_id"] == str(user_id) and order["idempotency_key"] == client_order_id:
                return await self.get_detail(user_id, UUID(order["id"]))
        return None

    async def create_sandbox_order(
        self,
        *,
        user_id: UUID,
        credential_id: UUID | None,
        order_payload: dict,
        fills: list[dict],
        events: list[dict],
    ) -> dict:
        created_at = order_payload.get("created_at") or self._now()
        order = {
            "id": str(uuid4()),
            "user_id": str(user_id),
            "credential_id": str(credential_id) if credential_id else None,
            "created_at": created_at,
            "updated_at": created_at,
            **order_payload,
        }
        self._orders.append(order)
        for fill in fills:
            self._fills.append(
                {
                    "id": str(uuid4()),
                    "order_id": order["id"],
                    "user_id": str(user_id),
                    "created_at": fill.get("filled_at") or created_at,
                    **fill,
                }
            )
        for event in events:
            self._events.append(
                {
                    "id": str(uuid4()),
                    "order_id": order["id"],
                    "user_id": str(user_id),
                    "created_at": event.get("created_at") or created_at,
                    **event,
                }
            )
        return await self.get_detail(user_id, UUID(order["id"]))

    async def list_orders(
        self,
        user_id: UUID,
        *,
        symbol: str | None = None,
        status: str | None = None,
        limit: int = 50,
        cursor: str | None = None,
    ) -> tuple[list[dict], str | None]:
        rows = [row for row in self._orders if row["user_id"] == str(user_id)]
        if symbol:
            rows = [row for row in rows if row["symbol"] == symbol]
        if status:
            rows = [row for row in rows if row["status"] == status]
        if cursor:
            decoded = self._decode_cursor(cursor)
            if decoded is not None:
                cursor_created_at, cursor_id = decoded
                rows = [
                    row
                    for row in rows
                    if row["created_at"] < cursor_created_at
                    or (
                        cursor_id is not None
                        and row["created_at"] == cursor_created_at
                        and row["id"] < cursor_id
                    )
                ]
        rows.sort(key=lambda row: (row["created_at"], row["id"]), reverse=True)
        next_cursor = self._encode_cursor(rows[limit - 1]) if len(rows) > limit else None
        page = rows[:limit]
        return [self._with_fills(row) for row in page], next_cursor

    def _with_fills(self, order: dict) -> dict:
        fills = [
            row
            for row in self._fills
            if row["user_id"] == order["user_id"] and row["order_id"] == order["id"]
        ]
        return {**order, "fills": fills}

    async def get_detail(self, user_id: UUID, order_id: UUID) -> dict | None:
        order = next(
            (
                row
                for row in self._orders
                if row["user_id"] == str(user_id) and row["id"] == str(order_id)
            ),
            None,
        )
        if order is None:
            return None
        fills = [
            row
            for row in self._fills
            if row["user_id"] == str(user_id) and row["order_id"] == str(order_id)
        ]
        events = [
            row
            for row in self._events
            if row["user_id"] == str(user_id) and row["order_id"] == str(order_id)
        ]
        events.sort(key=lambda row: row["created_at"])
        return {**order, "fills": fills, "events": events}


class FakeBinanceSandboxClient:
    """Offline Binance Testnet fake for sandbox route tests."""

    API_URL = "https://testnet.binance.vision/api"

    def __init__(self) -> None:
        self.created_orders: list[dict] = []
        self.kline_calls = 0

    async def get_exchange_symbols(self) -> set[str]:
        return {"BTCUSDT", "ETHUSDT"}

    async def get_klines(
        self,
        *,
        symbol: str,
        interval: str,
        limit: int,
        start_time=None,
        end_time=None,
    ) -> list[list]:
        self.kline_calls += 1
        return [
            [
                1760000000000,
                "50000.00",
                "51000.00",
                "49000.00",
                "50500.00",
                "12.5",
                1760003599999,
                "0",
                42,
                "0",
                "0",
                "0",
            ]
        ][:limit]

    async def get_account_balances(self) -> list[dict[str, str]]:
        return [
            {"asset": "USDT", "free": "1000.00", "locked": "0"},
            {"asset": "BTC", "free": "1.0", "locked": "0.1"},
            {"asset": "ZERO", "free": "0", "locked": "0"},
        ]

    async def create_order(self, **payload) -> dict:
        self.created_orders.append(payload)
        return {
            "orderId": 12345,
            "clientOrderId": payload["newClientOrderId"],
            "symbol": payload["symbol"],
            "side": payload["side"],
            "type": payload["type"],
            "status": "FILLED" if payload["type"] == "MARKET" else "NEW",
            "price": payload.get("price", "0"),
            "origQty": payload.get("quantity", "0"),
            "executedQty": payload.get("quantity", "0"),
            "cummulativeQuoteQty": payload.get("quoteOrderQty", "0"),
            "transactTime": 1760000000000,
            "fills": [
                {
                    "tradeId": "trade-123",
                    "price": payload.get("price", "50000.00"),
                    "qty": payload.get("quantity", "0.001"),
                    "commission": "0",
                    "commissionAsset": "BNB",
                }
            ],
        }


# ── JWT Helper ───────────────────────────────────────────────────────
def create_test_jwt(
    user_id: UUID | str = USER_A_ID,
    *,
    expired: bool = False,
    secret: str = TEST_JWT_SECRET,
    audience: str = "authenticated",
    issuer: str = f"{TEST_SUPABASE_URL}/auth/v1",
) -> str:
    """Create a JWT for testing purposes."""
    now = _dt.datetime.now(_dt.timezone.utc)
    payload = {
        "sub": str(user_id),
        "aud": audience,
        "iss": issuer,
        "iat": now,
        "exp": now + _dt.timedelta(hours=-1 if expired else 1),
    }
    return jwt.encode(payload, secret, algorithm="HS256")


class FakeWebSocketManager:
    """In-memory WebSocket manager fake."""
    
    async def subscribe(self, websocket, symbols: list[str] | str):
        pass

    async def unsubscribe(self, websocket, symbols: list[str] | str):
        pass


# ── App Fixture ──────────────────────────────────────────────────────
def _build_test_settings(**overrides) -> Settings:
    """Create a Settings object for testing."""
    defaults = {
        "APP_NAME": "TradingClaw-Test",
        "ENVIRONMENT": "testing",
        "SUPABASE_URL": TEST_SUPABASE_URL,
        "SUPABASE_SERVICE_ROLE_KEY": "test-service-role-key",
        "SUPABASE_JWT_SECRET": TEST_JWT_SECRET,
        "SUPABASE_JWT_ISSUER": f"{TEST_SUPABASE_URL}/auth/v1",
        "CREDENTIAL_ENCRYPTION_KEY": FERNET_KEY,
        "AGENT_INGEST_API_KEY": TEST_AGENT_API_KEY,
        "CORS_ORIGINS": "*",
        "LIVE_TRADING_ENABLED": False,
        "BINANCE_USE_TESTNET": True,
        "BINANCE_TESTNET_BASE_URL": "https://testnet.binance.vision",
        "BINANCE_BASE_URL": "https://testnet.binance.vision",
        "BINANCE_WS_URL": "wss://stream.testnet.binance.vision:9443",
    }
    defaults.update(overrides)
    return Settings(**defaults)


@pytest.fixture()
def fake_profile_repo():
    return FakeProfileRepository()


@pytest.fixture()
def fake_agent_result_repo():
    return FakeAgentResultRepository()


@pytest.fixture()
def fake_credential_repo():
    return FakeCredentialRepository()


@pytest.fixture()
def fake_order_repo():
    return FakeOrderRepository()


@pytest.fixture()
def simulation_store():
    return SimulationStore()


@pytest.fixture()
def test_settings():
    return _build_test_settings()


@pytest.fixture()
def test_app(
    test_settings,
    fake_profile_repo,
    fake_agent_result_repo,
    fake_credential_repo,
    fake_order_repo,
    simulation_store,
    monkeypatch,
):
    """Create a FastAPI app with all deps overridden for testing."""
    from src.apps.api.routes.profiles import _get_service as _get_profile_service
    from src.apps.api.routes.agent_results import (
        _get_service as _get_agent_result_service,
    )
    from src.apps.api.routes.credentials import (
        _get_service as _get_credential_service,
    )
    from src.apps.core.config import get_settings
    import src.apps.main as main_module

    monkeypatch.setattr(main_module, "get_settings", lambda: test_settings)
    app = main_module.create_app()
    app.state.simulation_store = simulation_store
    app.state.ws_manager = FakeWebSocketManager()
    app.state.binance_sandbox_service = BinanceSandboxService(
        settings=test_settings,
        credential_service=CredentialService(fake_credential_repo, test_settings),
        client_factory=lambda api_key="", secret_key="": FakeBinanceSandboxClient(),
        order_repository=fake_order_repo,
    )
    app.state.market_data_service = MarketDataService(
        ConnectorRegistry(),
        binance_sandbox_service=app.state.binance_sandbox_service,
    )

    # Override deps
    app.dependency_overrides[get_settings] = lambda: test_settings
    app.dependency_overrides[_get_profile_service] = lambda: ProfileService(
        fake_profile_repo
    )
    app.dependency_overrides[_get_agent_result_service] = lambda: AgentResultService(
        fake_agent_result_repo
    )
    app.dependency_overrides[_get_credential_service] = lambda: CredentialService(
        fake_credential_repo, test_settings
    )

    return app


@pytest_asyncio.fixture()
async def async_client(test_app):
    """httpx AsyncClient connected to the test app."""
    transport = ASGITransport(app=test_app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        yield client


@pytest.fixture()
def auth_headers():
    """Authorization headers for user A."""
    token = create_test_jwt(USER_A_ID)
    return {"Authorization": f"Bearer {token}"}


@pytest.fixture()
def auth_headers_b():
    """Authorization headers for user B."""
    token = create_test_jwt(USER_B_ID)
    return {"Authorization": f"Bearer {token}"}


# ══════════════════════════════════════════════════════════════════════
# Phase 2 fixtures for exchange connectors and market data service
# ══════════════════════════════════════════════════════════════════════




class FakeExchangeClient:
    """In-memory exchange client implementing IExchangeClient with canned data."""

    PROVIDER = "fake"

    async def get_assets(self) -> list[Asset]:
        return [
            Asset(symbol="BTCUSDT", base_asset="BTC", quote_asset="USDT", provider=self.PROVIDER),
            Asset(symbol="ETHUSDT", base_asset="ETH", quote_asset="USDT", provider=self.PROVIDER),
        ]

    async def get_ticker(self, symbol: str) -> Ticker:
        return Ticker(
            symbol=symbol,
            provider=self.PROVIDER,
            price="50000.00",
            volume_24h="1000.00",
            change_24h_pct="2.50",
            high_24h="51000.00",
            low_24h="49000.00",
            timestamp=datetime(2026, 1, 1, tzinfo=timezone.utc),
        )

    async def get_ohlcv(
        self, symbol: str, interval: str = "1h", limit: int = 24
    ) -> list[OHLCV]:
        return [
            OHLCV(
                symbol=symbol,
                provider=self.PROVIDER,
                timestamp=datetime(2026, 1, 1, tzinfo=timezone.utc),
                open="49000.00",
                high="51000.00",
                low="48500.00",
                close="50000.00",
                volume="800.00",
            )
        ]

    async def get_order_book(self, symbol: str, limit: int = 20) -> OrderBookResponse:
        return OrderBookResponse(
            symbol=symbol.upper(),
            provider=self.PROVIDER,
            source="binance_testnet",
            depth=limit,
            timestamp=datetime(2026, 1, 1, tzinfo=timezone.utc),
            last_update_id="123",
            bids=[OrderBookLevel(price="49999.00", quantity="0.50")],
            asks=[OrderBookLevel(price="50001.00", quantity="0.45")],
        )

    async def get_recent_trades(
        self,
        symbol: str,
        limit: int = 50,
    ) -> RecentTradesResponse:
        return RecentTradesResponse(
            symbol=symbol.upper(),
            provider=self.PROVIDER,
            source="binance_testnet",
            timestamp=datetime(2026, 1, 1, tzinfo=timezone.utc),
            trades=[
                RecentTrade(
                    trade_id="1",
                    price="50000.00",
                    quantity="0.10",
                    side="unknown",
                    timestamp=datetime(2026, 1, 1, tzinfo=timezone.utc),
                    source="binance_testnet",
                )
            ][:limit],
        )


class FakeNotSupportedClient(FakeExchangeClient):
    """A fake connector that raises NotSupported for get_ohlcv."""

    PROVIDER = "fake-partial"

    async def get_ohlcv(self, symbol: str, interval: str = "1h", limit: int = 24) -> list[OHLCV]:
        raise NotSupported(provider=self.PROVIDER, operation="OHLCV")


class FakeUnavailableClient(FakeExchangeClient):
    """A fake connector that always raises ProviderUnavailable."""

    PROVIDER = "fake-unavailable"

    async def get_assets(self):
        from src.apps.external.errors import ProviderUnavailable
        raise ProviderUnavailable(self.PROVIDER)

    async def get_ticker(self, symbol: str):
        from src.apps.external.errors import ProviderUnavailable
        raise ProviderUnavailable(self.PROVIDER)

    async def get_ohlcv(self, symbol: str, interval: str = "1h", limit: int = 24):
        from src.apps.external.errors import ProviderUnavailable
        raise ProviderUnavailable(self.PROVIDER)


@pytest.fixture()
def fake_exchange_client():
    return FakeExchangeClient()


@pytest.fixture()
def fake_registry(fake_exchange_client):
    """ConnectorRegistry with a single fake provider."""
    reg = ConnectorRegistry()
    reg.register("fake", fake_exchange_client)
    return reg


@pytest.fixture()
def fake_market_data_service(fake_registry):
    """MarketDataService backed by fake registry."""
    return MarketDataService(fake_registry)
