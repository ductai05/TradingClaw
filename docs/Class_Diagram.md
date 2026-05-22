classDiagram
direction TB

    %% ========== INTERFACES (ABTRACTIONS) ==========
    class IPredictor {
        <<interface>>
        + predict(features: FeatureSet) PredictionResult
        + getFeatureImportance() FeatureImportance[]
    }
    class ILLMProvider {
        <<interface>>
        + complete(prompt: string, context?: string) string
        + getModelName() string
    }
    class IExchangeConnector {
        <<interface>>
        + getBalance(apiKey: string, secret: string) Balance
        + placeOrder(order: OrderRequest) OrderResult
        + cancelOrder(orderId: string) bool
        + checkAccountPermissions(apiKey: string, secret: string) Permissions
    }
    class INotificationService {
        <<interface>>
        + send(userId: string, message: NotificationMessage) void
    }
    class IVaultService {
        <<interface>>
        + encrypt(data: string, userId: string) EncryptedData
        + decrypt(encrypted: EncryptedData, userId: string) string
        + rotateKey(userId: string) void
    }
    class IDataProvider {
        <<interface>>
        + getOHLCV(symbol: string, from: DateTime, to: DateTime, interval: string) OHLCV[]
        + getSentiment(symbol: string, from: DateTime, to: DateTime) Sentiment[]
        + getNews(from: DateTime, to: DateTime, symbols?: string[]) NewsArticle[]
    }laz

    %% ========== CONCRETE PREDICTORS (Strategy Pattern) ==========
    class LSTMPredictor {
        - modelPath: string
        - scaler: Scaler
        + predict(features: FeatureSet) PredictionResult
        + getFeatureImportance() FeatureImportance[]
    }
    class SMAPredictor {
        - windowSize: int
        + predict(features: FeatureSet) PredictionResult
        + getFeatureImportance() FeatureImportance[]
    }
    IPredictor <|.. LSTMPredictor
    IPredictor <|.. SMAPredictor

    %% ========== CONCRETE LLM PROVIDERS ==========
    class OpenAIProvider {
        - apiKey: SecureString
        - baseUrl: string
        + complete(prompt: string, context?: string) string
        + getModelName() string
    }
    class GeminiProvider {
        - apiKey: SecureString
        + complete(prompt: string, context?: string) string
        + getModelName() string
    }
    class OpenRouterProvider {
        - apiKey: SecureString
        + complete(prompt: string, context?: string) string
        + getModelName() string
    }
    ILLMProvider <|.. OpenAIProvider
    ILLMProvider <|.. GeminiProvider
    ILLMProvider <|.. OpenRouterProvider

    %% ========== EXCHANGE CONNECTORS ==========
    class BinanceConnector {
        - baseUrl: string
        + getBalance(apiKey: string, secret: string) Balance
        + placeOrder(order: OrderRequest) OrderResult
        + cancelOrder(orderId: string) bool
        + checkAccountPermissions(apiKey: string, secret: string) Permissions
    }
    class VNDirectConnector {
        - baseUrl: string
        + getBalance(apiKey: string, secret: string) Balance
        + placeOrder(order: OrderRequest) OrderResult
        + cancelOrder(orderId: string) bool
        + checkAccountPermissions(apiKey: string, secret: string) Permissions
    }
    IExchangeConnector <|.. BinanceConnector
    IExchangeConnector <|.. VNDirectConnector

    %% ========== NOTIFICATION IMPL ==========
    class NotificationService {
        - telegramBot: TelegramClient
        - emailClient: EmailClient
        + send(userId: string, message: NotificationMessage) void
    }
    INotificationService <|.. NotificationService

    %% ========== VAULT IMPL ==========
    class AesVaultService {
        - keyStore: KeyManagementService
        + encrypt(data: string, userId: string) EncryptedData
        + decrypt(encrypted: EncryptedData, userId: string) string
        + rotateKey(userId: string) void
    }
    IVaultService <|.. AesVaultService

    %% ========== DATA PROVIDER ==========
    class MarketDataProvider {
        - cache: RedisClient
        + getOHLCV(...) OHLCV[]
        + getSentiment(...) Sentiment[]
        + getNews(...) NewsArticle[]
    }
    IDataProvider <|.. MarketDataProvider

    %% ========== AGENT ORCHESTRATOR + FALLBACK ==========
    class AgentOrchestrator {
        - predictorChain: IPredictor[]
        - llmChain: ILLMProvider[]
        - fallbackManager: FallbackManager
        + predictWithFallback(features: FeatureSet) PredictionResult
        + completeWithFallback(prompt: string, context?: string) string
    }
    class FallbackManager {
        <<static>>
        + getNextPredictor(exhausted: IPredictor[]) IPredictor
        + getNextLLM(exhausted: ILLMProvider[]) ILLMProvider
    }

    %% ========== AI AGENTS (Cốt lõi) ==========
    class InsightAgent {
        - predictor: IPredictor
        - llmProvider: ILLMProvider
        - dataProvider: IDataProvider
        + generateSignal(symbol: string) SignalResult
        + generateExplanation(signal: PredictionResult, features: FeatureSet) SignalExplanation
    }
    class MonitorAgent {
        - dataProvider: IDataProvider
        - notifier: INotificationService
        + monitorSentimentDigest() void
        + detectAnomalousMovement(price: Tick) bool
    }
    class TutorAgent {
        - llmProvider: ILLMProvider
        - orderRepository: OrderRepository
        - journalRepository: TradeJournalRepository
        + analyzeBehavior(userId: string, period: string) TutorReport
        + detectRealtimePattern(userId: string) PsychologyFlag[]
    }
    class RiskGuardAgent {
        - riskSettingsRepo: RiskSettingsRepository
        - userStateRepo: UserStateRepository
        - orderService: IOrderService
        - notifier: INotificationService
        + evaluate(currentState: PortfolioState, settings: RiskSettings) ViolationType?
        + applyCooldown(userId: string, reason: string) void
    }
    class BacktestAgent {
        - dataProvider: IDataProvider
        - strategyRepo: StrategyRepository
        + runBacktest(request: BacktestRequest) BacktestResult
    }
    class ExchangeOnboardingService {
        - vault: IVaultService
        - exchangeConnector: IExchangeConnector
        - auditLog: AuditLogService
        + onboardKeys(userId: string, rawKey: string, rawSecret: string, exchange: string) void
    }

    %% ========== CORE SERVICES ==========
    class IOrderService {
        <<interface>>
        + placeOrder(userId: string, order: OrderCreate) Order
        + cancelAllPending(userId: string) void
        + closeAllPositions(userId: string) void
    }
    class OrderService {
        - exchangeConnectors: Map~string.IExchangeConnector~
        - smartOrderEngine: SmartOrderEngine
        - userStateRepo: UserStateRepository
        - psychologyService: PsychologyService
        + placeOrder(...) Order
        + cancelAllPending(...) void
        + closeAllPositions(...) void
    }
    IOrderService <|.. OrderService

    class SmartOrderEngine {
        - orders: SmartOrder[]
        - priceStream: WebSocketClient
        + processTick(symbol: string, price: decimal) void
        + registerOrder(order: SmartOrder) void
        + removeOrder(orderId: string) void
    }

    class PsychologyService {
        - tutorAgent: TutorAgent
        - recentOrdersRepo: RecentOrdersRepository
        + getActiveFlags(userId: string) PsychologyFlag[]
    }

    class QuotaService {
        - usageLogRepo: ApiUsageLogRepository
        - quotaConfigRepo: QuotaConfigRepository
        + recordUsage(entry: ApiUsageLog) void
        + isBudgetExceeded(agentName: string) bool
        + recommendFallbackModel(agentName: string) string
    }

    class SemanticCache {
        +query_hash: string
        +response_text: string
        +model_name: string
        +created_at: DateTime
        +ttl_seconds: int
    }

    class AuditLogService {
        + log(userId: string, action: string, details: string, ip: string) void
    }

    class PortfolioSyncService {
        - exchangeConnectors: Map~string.IExchangeConnector~
        - balanceRepo: BalanceRepository
        - snapshotRepo: PortfolioSnapshotRepository
        + syncUser(userId: string) void
    }

    %% ========== CONTROLLERS (API Layer) ==========
    class SignalController {
        - insightAgent: InsightAgent
        + getSignal(symbol: string): SignalResult
        + getExplanation(signalId: string): SignalExplanation
    }
    class OrderController {
        - orderService: IOrderService
        - userStateRepo: UserStateRepository
        + createOrder(order: OrderCreate): Order
        + cancelOrder(orderId: string): void
    }
    class BacktestController {
        - backtestAgent: BacktestAgent
        + runBacktest(request: BacktestRequest): BacktestResult
    }
    class RiskController {
        - riskSettingsRepo: RiskSettingsRepository
        - riskGuard: RiskGuardAgent
        + updateSettings(userId: string, settings: RiskSettings): RiskSettings
        + unlockTrading(userId: string): void
    }
    class AdminController {
        - quotaService: QuotaService
        - usageLogRepo: ApiUsageLogRepository
        - systemLogRepo: SystemLogRepository
        + getUsageReport(period: string, groupBy: string): UsageReport
        + getProviderHealth(): ProviderHealth
        + updateQuotaConfig(config: QuotaConfig): void
    }
    class ExchangeController {
        - exchangeOnboarding: ExchangeOnboardingService
        + onboardExchange(userId: string, keys: ExchangeKeyInput): void
    }
    class TutorController {
        - tutorAgent: TutorAgent
        + getWeeklyReport(userId: string): TutorReport
    }

    %% ========== RELATIONSHIPS ==========
    InsightAgent --> IPredictor : uses
    InsightAgent --> ILLMProvider : uses
    InsightAgent --> IDataProvider : uses
    MonitorAgent --> IDataProvider
    MonitorAgent --> INotificationService
    TutorAgent --> ILLMProvider
    RiskGuardAgent --> IOrderService
    RiskGuardAgent --> INotificationService
    OrderService --> IExchangeConnector
    OrderService --> SmartOrderEngine
    OrderService --> PsychologyService
    ExchangeOnboardingService --> IVaultService
    ExchangeOnboardingService --> IExchangeConnector
    ExchangeOnboardingService --> AuditLogService
    SignalController --> InsightAgent
    SignalExplanation --|| Signal : explains
    OrderController --> IOrderService
    BacktestController --> BacktestAgent
    BacktestAgent --> BacktestStrategy : uses
    BacktestAgent --> BacktestResult : produces
    RiskController --> RiskGuardAgent
    AdminController --> QuotaService
    AgentOrchestrator --> IPredictor
    AgentOrchestrator --> ILLMProvider
    AgentOrchestrator --> FallbackManager
    SignalController --> Signal : returns
    InsightAgent --> Signal : creates
    Order --> Signal : references (signal_id)
    OrderService --> Order : creates
    User --> Order : places
    QuotaService --> SemanticCache : looks up
    PortfolioSyncService --> IExchangeConnector

    %% Models (simplified)
    class Signal {
        +id: UUID
        +asset_symbol: string
        +signal_type: SignalType
        +confidence: float
        +predictor_version: string
        +timestamp: DateTime
    }
    class Order {
        +id: UUID
        +user_id: UUID
        +signal_id: UUID?
        +asset_symbol: string
        +side: OrderSide
        +quantity: decimal
        +price: decimal
        +order_type: OrderType
        +status: OrderStatus
        +created_at: datetime
    }
    class Asset {
        +symbol: string
        +name: string
        +exchange: string
    }
    class SignalExplanation {
        + signal_id: UUID
        + explanation_text: string
        + shap_values: JSON
        + model_version: string
        + confidence_score: float
        + timestamp: DateTime
    }
    class FeatureSet {
        +features: Map<string, double>
    }
    class NewsArticle {
        + article_id: UUID
        + source: string
        + raw_text: string
        + summary: string
        + sentiment_score: float
        + fact_score: float
        + category: string
        + published_at: DateTime
    }
    class SmartOrder {
        + order_id: UUID
        + smart_type: SmartOrderType
        + trailing_distance: float
        + peak_price: decimal
        + actual_fill_price: decimal
        + linked_order_id: UUID?
        + status: OrderStatus
        + created_at: datetime
    }
    class SmartOrderType {
        <<enumeration>>
        +TRAILING
        +OCO
    }
    class RiskSettings {
        +user_id: UUID
        +scope: string
        +asset_symbol: string?
        +daily_loss_pct: float
        +volatility_pct: float
        +auto_close_enabled: bool
        +cooldown_hours: int
    }
    class UserState {
        + user_id: UUID
        + trading_locked: bool
        + lock_reason: string
        + lock_until: DateTime
    }
    class TradeJournal {
        + journal_id: UUID
        + order_id: UUID
        + emotion_note: string
        + market_condition_note: string
        + created_at: DateTime
    }
    class ApiUsageLog {
        + log_id: UUID
        + agent_name: string
        + model_name: string
        + input_tokens: int
        + output_tokens: int
        + cost_usd: decimal
        + user_id: UUID
        + timestamp: DateTime
    }
    class SystemLog {
        + log_id: UUID
        + service: string
        + error_type: string
        + fallback_chain: string[]
        + resolved_by: string
        + timestamp: DateTime
    }
    class BacktestStrategy {
        + id: UUID
        + user_id: UUID
        + name: string
        + entry_conditions: JSON
        + exit_conditions: JSON
        + created_at: DateTime
    }
    class BacktestResult {
        + id: UUID
        + strategy_id: UUID
        + metrics: JSON
        + trade_log: JSON
        + created_at: DateTime
    }
    class Balance {
        + user_id: UUID
        + asset_symbol: string
        + total: decimal
        + available: decimal
        + locked: decimal
        + updated_at: DateTime
    }
    class PortfolioSnapshot {
        + id: UUID
        + user_id: UUID
        + balances: JSON
        + total_value_usd: decimal
        + captured_at: DateTime
    }
    class UserExchangeConfig {
        + id: UUID
        + user_id: UUID
        + exchange_name: string
        + encrypted_api_key: string
        + encrypted_secret: string
        + key_status: string
        + last_verified_at: DateTime
    }
    class AuditLog {
        + id: UUID
        + user_id: UUID
        + action: string
        + details: string
        + ip_address: string
        + created_at: DateTime
    }
    class MarketSentiment {
        + id: UUID
        + asset_symbol: string
        + score: float
        + calculated_at: DateTime
    }
    class OHLCV {
        + symbol: string
        + timestamp: DateTime
        + open: decimal
        + high: decimal
        + low: decimal
        + close: decimal
        + volume: decimal
    }
    class UserPsychologyLog {
        + id: UUID
        + user_id: UUID
        + event_type: PsychologyFlagType
        + order_ids: UUID[]
        + created_at: DateTime
    }
    class TutorReport {
        + id: UUID
        + user_id: UUID
        + report_content: JSON
        + period: string
        + generated_at: DateTime
    }
    class QuotaConfig {
        + id: UUID
        + agent_name: string
        + monthly_budget_usd: decimal
        + soft_limit_pct: float
        + hard_limit_pct: float
    }
    class SemanticCache {
        + query_hash: string
        + response_text: string
        + model_name: string
        + created_at: DateTime
        + ttl_seconds: int
    }
