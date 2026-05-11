erDiagram
USERS ||--o{ ORDERS : places
USERS ||--o{ SMART_ORDERS : creates
USERS ||--o{ TRADE_JOURNALS : writes
USERS ||--o{ USER_PSYCHOLOGY_LOGS : has
USERS ||--o{ RISK_SETTINGS : configures
USERS ||--o{ USER_STATE : has
USERS ||--o{ USER_EXCHANGE_CONFIG : owns
USERS ||--o{ API_USAGE_LOGS : generates
USERS ||--o{ PORTFOLIO_SNAPSHOTS : has
USERS ||--o{ BALANCES : has
USERS ||--o{ TUTOR_REPORTS : receives

    SIGNAL_EXPLANATIONS ||--|| SIGNALS : explains
    ORDERS ||--o| SIGNALS : triggered_by
    ORDERS ||--o{ SMART_ORDERS : extends
    SMART_ORDERS ||--o| SMART_ORDERS : linked_to

    BACKTEST_STRATEGIES ||--o{ BACKTEST_RESULTS : produces
    USERS ||--o{ BACKTEST_STRATEGIES : owns

    NEWS_ARTICLES ||--o{ MARKET_SENTIMENT : contributes_to
    MARKET_SENTIMENT ||--o| ASSETS : refers
    MARKET_DATA_OHLCV ||--o| ASSETS : refers

    %% Table definitions (only key columns)
    USERS {
        uuid id PK
        string email
        string hashed_password
        timestamp created_at
    }
    ASSETS {
        string symbol PK
        string name
        string exchange
    }
    SIGNALS {
        uuid id PK
        string asset_symbol FK
        string signal_type "BUY/SELL"
        float confidence
        string predictor_version
        timestamp created_at
    }
    SIGNAL_EXPLANATIONS {
        uuid id PK
        uuid signal_id FK "unique"
        text explanation_text
        json shap_values
        string model_version
        float confidence_score
        timestamp timestamp
    }
    ORDERS {
        uuid id PK
        uuid user_id FK
        uuid signal_id FK "nullable"
        string asset_symbol
        string side "BUY/SELL"
        decimal quantity
        decimal price
        string order_type "MARKET/LIMIT"
        string status "FILLED/CANCELLED/..."
        timestamp created_at
    }
    SMART_ORDERS {
        uuid order_id PK, FK
        string smart_type "TRAILING/OCO"
        float trailing_distance
        decimal peak_price
        decimal actual_fill_price
        uuid linked_order_id FK "nullable"
        string status "PENDING/ACTIVE/FILLED"
    }
    USER_EXCHANGE_CONFIG {
        uuid id PK
        uuid user_id FK
        string exchange_name
        bytea encrypted_api_key "AES-256 encrypted, stored base64 in code"
        bytea encrypted_secret "AES-256 encrypted, stored base64 in code"
        string key_status "VALID/INVALID/PENDING"
        timestamp last_verified_at
    }
    RISK_SETTINGS {
        uuid id PK
        uuid user_id FK
        string scope "GLOBAL/ASSET"
        string asset_symbol "nullable"
        float daily_loss_pct
        float volatility_pct
        bool auto_close_enabled
        int cooldown_hours
    }
    USER_STATE {
        uuid user_id PK, FK
        bool trading_locked
        string lock_reason
        timestamp lock_until
    }
    TRADE_JOURNALS {
        uuid id PK
        uuid user_id FK
        uuid order_id FK
        string emotion_note
        text market_condition_note
        timestamp created_at
    }
    USER_PSYCHOLOGY_LOGS {
        uuid id PK
        uuid user_id FK
        string event_type "FOMO/REVENGE/OVERTRADING"
        uuid[] order_ids "array of UUID, in code List<UUID>"
        timestamp created_at
    }
    TUTOR_REPORTS {
        uuid id PK
        uuid user_id FK
        text report_content
        string period "DAILY/WEEKLY"
        timestamp generated_at
    }
    NEWS_ARTICLES {
        uuid id PK
        string source
        text raw_text
        text summary
        float sentiment_score
        float fact_score
        string category
        timestamp published_at
    }
    MARKET_SENTIMENT {
        uuid id PK
        string asset_symbol FK
        float score
        timestamp calculated_at
    }
    MARKET_DATA_OHLCV {
        string symbol PK
        timestamp timestamp PK
        decimal open
        decimal high
        decimal low
        decimal close
        decimal volume
    }
    BACKTEST_STRATEGIES {
        uuid id PK
        uuid user_id FK
        string name
        json entry_conditions
        json exit_conditions
        timestamp created_at
    }
    BACKTEST_RESULTS {
        uuid id PK
        uuid strategy_id FK
        json metrics "win_rate, sharpe, drawdown"
        json trade_log
        timestamp created_at
    }
    PORTFOLIO_SNAPSHOTS {
        uuid id PK
        uuid user_id FK
        json balances "Breakdown by asset"
        decimal total_value_usd
        timestamp captured_at
    }
    BALANCES {
        uuid id PK
        uuid user_id FK
        string asset_symbol FK
        decimal total
        decimal available
        decimal locked
        timestamp updated_at
    }
    API_USAGE_LOGS {
        uuid id PK
        uuid user_id FK
        string agent_name
        string model_name
        int input_tokens
        int output_tokens
        decimal cost_usd
        timestamp timestamp
    }
    QUOTA_CONFIG {
        uuid id PK
        string agent_name
        decimal monthly_budget_usd
        float soft_limit_pct
        float hard_limit_pct
    }
    SEMANTIC_CACHE {
        string query_hash PK
        text response_text
        string model_name
        timestamp created_at
        int ttl_seconds
    }
    SYSTEM_LOGS {
        uuid id PK
        string service
        string error_type
        string[] fallback_chain
        string resolved_by
        timestamp timestamp
    }
    AUDIT_LOGS {
        uuid id PK
        uuid user_id FK
        string action
        string details
        string ip_address
        timestamp created_at
    }
