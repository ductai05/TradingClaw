# Real Market-Data Integration — Audit & Proposal

_Status: proposal • Scope: replace remaining mock/sample data with real sources._

## 1. Current state (what is ALREADY real)

TradingClaw is mostly wired to real data already:

| Surface | Source | Real? |
| --- | --- | --- |
| Market prices / OHLCV / tickers | Binance **Spot Testnet** (`/api/v1/market-data/binance/*`) via `BinanceClient` | ✅ real (testnet) |
| Live streaming | Binance WS (`/ws/market/{symbol}`) | ✅ real |
| News feed + sentiment | `NewsService` (RSS + GNews/CryptoPanic/AlphaVantage optional) → FinBERT scoring, persisted | ✅ real |
| ML forecast / anomaly / sentiment | External ML gateway (Kronos, Isolation Forest, FinBERT) | ✅ real |
| Reports panels | ML result persistence history (Supabase) | ✅ real (mock only behind `VITE_USE_MOCK_DATA`) |
| Sandbox balances / orders | Binance Testnet sandbox service | ✅ real (testnet) |

`VITE_ENABLE_MOCKS=false` and `VITE_USE_MOCK_DATA` is unset in `.env`, so MSW and demo fixtures are **off** by default.

## 2. Remaining mock / sample / placeholder surfaces

| Surface | File | Issue | Priority |
| --- | --- | --- | --- |
| Journal entries | `features/journal/journal-storage.ts` | Persisted to **localStorage only**; no backend table/endpoint (documented gap noted in Journal UI). | High |
| Reports demo fixtures | `features/reports/reports-mock-data.ts` + `reports-api.ts` | Only used when `VITE_USE_MOCK_DATA=true`; safe but should be dev-only. | Low |
| Dashboard candle fallback | `features/dashboard/dashboard-mock-candles.ts` | Synthetic candles as a fallback when history is empty. | Medium |
| Market data source | Binance **Testnet** | Real API but testnet prices, not production/mainnet market data. | Medium (by design — `LIVE_TRADING_ENABLED=false`) |

## 3. Real data source options

### Crypto (primary asset class today)
- **Binance mainnet REST/WS** — swap `BINANCE_BASE_URL`/`BINANCE_WS_URL` to production for real prices while keeping trading disabled. Free, no key for public market data. _Lowest-effort win._
- **CoinGecko / CoinMarketCap** — broad spot prices, market cap, historical. Free tiers, good for dashboard breadth.
- **Kraken / Coinbase** — alternative exchange feeds for redundancy.

### Equities / broader markets (if expanding beyond crypto)
- **Alpha Vantage** — already have `ALPHA_VANTAGE_API_KEY` slot; stocks + FX + crypto, 5 req/min free.
- **Finnhub** — real-time stock quotes, company news, generous free tier. Good news+price combo.
- **Polygon.io** — high-quality US equities/options, paid.
- **Twelve Data** — unified stocks/FX/crypto REST + WS.

### News / sentiment (already partially integrated)
- **CryptoPanic** (`CRYPTOPANIC_API_KEY`) — crypto news aggregator, already supported.
- **GNews** (`GNEWS_API_KEY`) — general financial news, already supported.
- **NewsAPI.org / Marketaux / Finnhub news** — add breadth; feed the existing FinBERT pipeline unchanged.

## 4. Proposed phased plan

**Phase A — zero-risk realness (1–2 days)**
1. Point Binance base/WS URLs at **mainnet public endpoints** for market data (keep `LIVE_TRADING_ENABLED=false`, keep sandbox for orders). Prices become real without touching execution safety.
2. Enable at least one news key (GNews or CryptoPanic) so the FinBERT pipeline has steady real inputs.
3. Gate `dashboard-mock-candles.ts` behind an explicit dev flag; prefer empty/unavailable states over synthetic candles in production.

**Phase B — journal persistence (3–5 days)**
4. Add backend journal endpoints (`POST/GET/DELETE /api/v1/journal/entries`) + Supabase table, owner-scoped by JWT (mirrors existing repository/service/route pattern). Migrate `journal-storage.ts` to the shared API client with localStorage as offline fallback only. This also lets the new `/tutor/feedback` coaching persist server-side.

**Phase C — breadth & redundancy (optional)**
5. Introduce a provider abstraction for a second price source (CoinGecko/Finnhub) behind the existing connector registry for failover and non-Binance symbols.
6. If equities are in scope, add Finnhub or Alpha Vantage as a new connector; the ML/news pipelines are source-agnostic and need no change.

## 5. Risk & safety notes
- Keep `LIVE_TRADING_ENABLED=false`; real **market data** is independent of real **execution**.
- New keys are server-side only (never `VITE_*` unless truly browser-safe).
- Respect provider rate limits; reuse the existing in-memory/TTL caching pattern (see ML gateway `SimpleMemoryCache`).
