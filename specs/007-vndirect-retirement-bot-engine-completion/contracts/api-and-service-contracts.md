# Contracts: VNDirect Retirement and Bot Engine Completion

## HTTP Error Contract: VNDirect Provider Rejection

Applies to:

- `GET /api/v1/market-data/vndirect/assets`
- `GET /api/v1/market-data/vndirect/ticker/{symbol}`
- `GET /api/v1/market-data/vndirect/ohlcv/{symbol}`
- `PUT /api/v1/credentials/vndirect`
- `GET /api/v1/credentials/vndirect`
- `POST /api/v1/credentials/vndirect/verify`
- `DELETE /api/v1/credentials/vndirect`

Status:

- HTTP 400 Bad Request or HTTP 422 Unprocessable Entity

Body:

```json
{
  "code": "provider_not_supported",
  "message": "VNDirect is no longer supported by active TradingClaw backend APIs.",
  "field": "provider",
  "value": "vndirect"
}
```

Rules:

- No `provider_retired` response.
- No mock replacement payload.
- No service dispatch after validation fails.

## Bot Simulation Create Contract

Endpoint:

```text
POST /api/v1/bots/simulations
```

Request body with sandbox execution intent:

```json
{
  "simulation_type": "trailing_stop",
  "symbol": "BTCUSDT",
  "config": {
    "entry_price": "50000.00",
    "trailing_distance": "2000.00"
  },
  "execution_intent": {
    "enabled": true,
    "side": "SELL",
    "type": "MARKET",
    "quantity": "0.001"
  }
}
```

OCO example:

```json
{
  "simulation_type": "oco",
  "symbol": "BTCUSDT",
  "config": {
    "entry_price": "50000.00",
    "take_profit_price": "55000.00",
    "stop_loss_price": "48000.00"
  },
  "execution_intent": {
    "enabled": true,
    "side": "SELL",
    "type": "LIMIT",
    "quantity": "0.001",
    "price": "55000.00",
    "time_in_force": "GTC"
  }
}
```

Validation:

- `execution_intent.enabled=false` or omitted means alert-only.
- `type` must be `MARKET` or `LIMIT`.
- Live, margin, futures, leverage, withdrawal, stop, and non-Testnet fields are rejected.

## Bot Simulation Response Contract

Response additions:

```json
{
  "simulation_id": "00000000-0000-0000-0000-000000000000",
  "status": "TRIGGERED",
  "execution_intent": {
    "enabled": true,
    "side": "SELL",
    "type": "MARKET",
    "quantity": "0.001",
    "quote_order_qty": null,
    "price": null,
    "time_in_force": null
  },
  "order_execution": {
    "status": "SUBMITTED",
    "idempotency_key": "bot-<hash>",
    "sandbox_order_id": "123456",
    "client_order_id": "bot-<hash>",
    "failure_code": null,
    "failure_message": null,
    "triggered_leg": "trailing_stop",
    "updated_at": "2026-06-01T00:00:00Z"
  }
}
```

Rules:

- `status=TRIGGERED` can appear with `order_execution.status=FAILED` or `BLOCKED`.
- Secret fields are forbidden.
- `idempotency_key` must be deterministic for a trigger event.

## Service Contract: WebSocket Tick Listener

Interface shape:

```python
TickListener = Callable[[str, dict[str, object]], Awaitable[None]]

class WebSocketManager:
    def add_tick_listener(self, listener: TickListener) -> None: ...
    def remove_tick_listener(self, listener: TickListener) -> None: ...
```

Rules:

- Listeners receive normalized tick payloads.
- Listener failure is logged and must not disconnect WebSocket clients.
- Bot subscriptions keep upstream symbol streams active even without frontend WebSocket clients.

## Service Contract: BotTickEvaluator

Interface shape:

```python
class BotTickEvaluator:
    async def start(self) -> None: ...
    async def stop(self) -> None: ...
    async def enqueue_tick(self, symbol: str, payload: dict[str, object]) -> None: ...
    def register_symbol(self, symbol: str) -> None: ...
    def unregister_symbol(self, symbol: str) -> None: ...
    def health(self) -> BotEvaluatorHealth: ...
```

Rules:

- `enqueue_tick()` must be non-blocking from WebSocket client perspective.
- Queue capacity is bounded.
- Triggered and stopped simulations ignore later ticks.
- Sandbox order calls happen after terminal simulation transition checks.

## Service Contract: BinanceSandboxService

Canonical triggered execution method:

```python
async def create_sandbox_order(
    self,
    user_id: UUID,
    request: SandboxOrderRequest,
) -> SandboxOrder:
    ...
```

Rules:

- Must validate `BINANCE_TESTNET_BASE_URL` dynamically through guarded client construction.
- Must use `binance_testnet` credentials.
- Must support Spot `MARKET` and `LIMIT` only.
- Must reject unsupported symbols, insufficient virtual funds, and non-Testnet configuration.
- Must not expose raw credentials in errors or return values.

## Middleware Contract: LLM Usage Logging

Request-scope collector:

```python
class LLMUsageCollector:
    def record_usage(
        self,
        *,
        model_name: str,
        prompt_tokens: int,
        completion_tokens: int,
    ) -> None: ...
```

Middleware rules:

- Bind collector to request context.
- Bind authenticated user id when available.
- Flush valid usage records after route handling.
- Preserve user-facing response if usage persistence fails.
- Log sanitized operational errors only.

Database write body:

```json
{
  "user_id": "00000000-0000-0000-0000-000000000000",
  "model_name": "llama-3.1-70b-versatile",
  "prompt_tokens": 100,
  "completion_tokens": 50,
  "total_tokens": 150,
  "cost": "0.00012345",
  "timestamp": "2026-06-01T00:00:00Z"
}
```

Forbidden fields:

- prompt
- completion
- api_key
- secret_key
- jwt
- signed_payload
- exchange_credentials
