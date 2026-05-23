# Data Contracts / DTOs — TradingClaw

> **Source**: Migrated from `docs/api/data-contracts.md` on 2026-05-23.

Intermediate data classes used across the backend. These DTOs are the **parameters and return types** for interfaces, agents, services, and controllers.

> **Naming convention:** Pure DTOs without dedicated database tables, such as `UsageReport` and `ProviderHealth`, exist only in code. Entities with database tables are documented in [`docs/backend/architecture/database-design.md`](../architecture/database-design.md) with column types and constraints.

---

## Enumerations

```python
class SignalType(str, Enum):
    BUY = "BUY"
    SELL = "SELL"
    HOLD = "HOLD"

class OrderSide(str, Enum):
    BUY = "BUY"
    SELL = "SELL"

class OrderType(str, Enum):
    MARKET = "MARKET"
    LIMIT = "LIMIT"

class OrderStatus(str, Enum):
    PENDING = "PENDING"
    ACTIVE = "ACTIVE"
    FILLED = "FILLED"
    CANCELLED = "CANCELLED"
    PARTIAL = "PARTIAL"
    REJECTED = "REJECTED"

class SmartOrderType(str, Enum):
    TRAILING = "TRAILING"
    OCO = "OCO"

class NotificationChannel(str, Enum):
    TELEGRAM = "TELEGRAM"
    EMAIL = "EMAIL"
    IN_APP = "IN_APP"
    PUSH = "PUSH"

class NotificationPriority(str, Enum):
    HIGH = "HIGH"
    NORMAL = "NORMAL"
    LOW = "LOW"

class PsychologyFlagType(str, Enum):
    FOMO = "FOMO"
    REVENGE = "REVENGE"
    OVERTRADING = "OVERTRADING"

class SeverityLevel(str, Enum):
    WARNING = "WARNING"
    CRITICAL = "CRITICAL"

class ViolationType(str, Enum):
    DAILY_LOSS_EXCEEDED = "DAILY_LOSS_EXCEEDED"
    VOLATILITY_VIOLATION = "VOLATILITY_VIOLATION"
    SENTIMENT_EXTREME = "SENTIMENT_EXTREME"
```

---

## Prediction & Signal (SC-01)

```python
class FeatureImportance(BaseModel):
    feature_name: str
    importance_score: float
    direction: str  # "positive" | "negative"

class FeatureSet(BaseModel):
    features: dict[str, float]  # e.g. {"RSI": 72.3, "sentiment": 0.8}

class PredictionResult(BaseModel):
    raw_forecast: list[float]
    feature_importance: list[FeatureImportance]
    confidence: float
    model_version: str
    timestamp: datetime

class SignalResult(BaseModel):
    symbol: str
    signal_type: SignalType
    confidence: float
    predicted_price: Decimal
    timestamp: datetime
    model_version: str
    feature_importance: list[FeatureImportance]

# PredictionResult = raw output from IPredictor
# SignalResult = processed output from InsightAgent (has signal_type decision)
```

---

## Orders (SC-05)

```python
class OrderRequest(BaseModel):
    symbol: str
    side: OrderSide
    quantity: Decimal
    price: Decimal | None   # None for MARKET orders
    order_type: OrderType
    client_order_id: str

class OrderResult(BaseModel):
    exchange_order_id: str
    status: OrderStatus
    filled_quantity: Decimal
    average_fill_price: Decimal
    commission: Decimal

class OrderCreate(BaseModel):
    symbol: str
    side: OrderSide
    quantity: Decimal
    price: Decimal | None
    order_type: OrderType
    client_order_id: str
    signal_id: UUID | None
    smart_order_config: SmartOrderConfig | None

class SmartOrderConfig(BaseModel):
    smart_type: SmartOrderType
    trailing_distance: float | None   # for TRAILING
    take_profit_price: Decimal | None  # for OCO
    stop_loss_price: Decimal | None    # for OCO
```

---

## Portfolio & Balance (SC-08)

```python
class Balance(BaseModel):
    asset_symbol: str
    total: Decimal
    available: Decimal
    locked: Decimal

class PortfolioState(BaseModel):
    user_id: UUID
    current_positions: list[Position]
    unrealized_pnl: Decimal
    today_pnl: Decimal

class Position(BaseModel):
    symbol: str
    size: Decimal
    entry_price: Decimal
    current_price: Decimal
```

---

## Exchange Permissions (SC-06)

```python
class Permissions(BaseModel):
    has_withdrawal: bool
    has_trade: bool
    has_read: bool

class EncryptedData(BaseModel):
    ciphertext: str   # base64
    iv: str           # base64
    # API key is decrypted by VaultService before being passed to connectors
```

---

## Notifications (SC-02, SC-04)

```python
class NotificationMessage(BaseModel):
    title: str
    body: str
    channel: NotificationChannel
    priority: NotificationPriority
```

---

## Risk Guard (SC-04)

```python
class RiskSettings(BaseModel):
    user_id: UUID
    scope: str   # "GLOBAL" | "ASSET"
    asset_symbol: str | None
    daily_loss_pct: float
    volatility_pct: float
    auto_close_enabled: bool
    cooldown_hours: int
```

---

## Psychology & Tutor (SC-07)

```python
class PsychologyFlag(BaseModel):
    type: PsychologyFlagType
    severity: SeverityLevel
    message: str
    trigger_order_ids: list[UUID]

class BehaviorPattern(BaseModel):
    pattern_type: PsychologyFlagType
    occurrences: int
    example_order_ids: list[UUID]
    description: str

class TutorReport(BaseModel):
    user_id: UUID
    period: str   # "7d" | "30d"
    generated_at: datetime
    behaviors: list[BehaviorPattern]
    summary: str
    # Serialized to JSON and stored in tutor_reports.report_content
```

---

## Backtest (SC-03)

```python
class BacktestRequest(BaseModel):
    strategy_id: UUID
    start_date: datetime
    end_date: datetime
    symbols: list[str]
    initial_capital: Decimal

class BacktestMetrics(BaseModel):
    win_rate: float
    total_return: float
    max_drawdown: float
    sharpe_ratio: float
    avg_holding_time_hours: float

class TradeRecord(BaseModel):
    entry_time: datetime
    exit_time: datetime
    symbol: str
    side: OrderSide
    entry_price: Decimal
    exit_price: Decimal
    pnl: Decimal
```

---

## Market Data (SC-01, SC-02, SC-03)

```python
class OHLCV(BaseModel):
    symbol: str
    timestamp: datetime
    open: Decimal
    high: Decimal
    low: Decimal
    close: Decimal
    volume: Decimal

class Sentiment(BaseModel):
    asset_symbol: str
    score: float   # -1.0 to +1.0
    timestamp: datetime
```

---

## LLM & Cost Governance (SC-09, SC-10)

```python
class LLMResult(BaseModel):
    text: str
    model: str
    provider: str   # "groq" | "openrouter" | "gemini" | "openai" | "rule_based"
    prompt_tokens: int
    completion_tokens: int
    total_tokens: int
    estimated_cost_usd: Decimal
    request_id: str
    latency_ms: int
    cache_hit: bool = False

class UsageReport(BaseModel):
    period: str
    total_cost: Decimal
    by_agent: dict[str, Decimal]
    by_user: dict[str, Decimal]

class ProviderHealth(BaseModel):
    provider_name: str
    uptime_percent: float
    fallback_rate: float
```
