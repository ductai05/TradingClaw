# Backend Frontend API Gap Audit

## Phase B1 Avatar Upload Contract

Status: gap confirmed.

The frontend can read and patch `avatar_url` through `GET/PATCH /api/v1/profiles/me`, but no documented backend contract currently provides a safe avatar image upload flow. Phase B1 therefore keeps avatar upload disabled in the account menu and displays the existing avatar URL only when the profile/auth data already contains one.

Required backend contract before enabling upload:

- Avatar upload endpoint with Supabase Auth protection.
- Maximum file size and MIME allowlist.
- Storage target, signed URL behavior, and retention rules.
- Validation and moderation expectations for image content.
- `profile.avatar_url` update semantics and error responses.

Security note: Phase B1 does not store raw image data, object storage secrets, signed upload URLs, or credential material in browser storage.

## Phase B1 Backend Health Contract

Status: usable public contract.

The app shell status indicator uses the documented public `GET /health` endpoint at the backend root derived from `VITE_API_URL`. Frontend calls still go through the shared API client instance; Phase B1 does not introduce a separate fetch or Axios client.

## Phase B1 Dashboard Portfolio Contract

Status: gap confirmed.

The frontend dashboard displays empty/unavailable warnings ("Portfolio backend contract is not available for this screen") because the backend `/api/v1/monitor/status` endpoint conforms to the `MonitorStatusResponse` schema, which provides bot counts and component status but lacks any portfolio fields. No backend service or database schema currently computes or tracks historical portfolio values or user wallet balances.

Required backend contract before enabling:
- A database model to persist historical portfolio balances or assets.
- A service on the backend to query current exchange holdings, calculate overall portfolio value in base currency (e.g. USDT), and determine percent changes.
- Updates to the Pydantic `MonitorStatusResponse` model to include a `portfolio` field matching the frontend `PortfolioValueSummary` expectation (including value, change percentage, and trend line data points).

## Phase B2 OpenAI-Compatible Provider Configuration Contract

Status: gap confirmed.

The active backend documentation for LLM providers covers sanitized usage logging through `llm_token_logs` and `record_llm_usage(...)`. It does not document an authenticated provider-configuration endpoint, encrypted provider secret persistence, provider metadata listing, or a server-side test-connection endpoint. Phase B2 therefore keeps provider connection testing disabled and does not persist raw provider API keys in browser storage.

Required backend contract before enabling provider persistence or connection testing:

- Authenticated `GET /api/v1/llm/providers` endpoint returning provider metadata only, with masked key state and no raw API keys.
- Authenticated `POST /api/v1/llm/providers` or `PATCH /api/v1/llm/providers/{id}` endpoint that accepts OpenAI-compatible provider name, base URL, model id, max tokens, optional temperature, and raw API key over HTTPS, then stores the key encrypted server-side.
- Authenticated `POST /api/v1/llm/providers/test` endpoint that performs the OpenAI-compatible connectivity check server-side and returns connected, invalid, timeout, or backend error states without exposing provider request payloads or secrets.
- Explicit error model for invalid URL, invalid key, unsupported API type, model unavailable, timeout, unauthorized, and rate-limited provider responses.
- Audit logging that records sanitized provider state changes without prompt text, completion text, raw API keys, auth tokens, reset links, or provider response bodies.

Security note: Phase B2 does not call third-party provider endpoints from the browser and does not store provider API keys in `localStorage`, `sessionStorage`, source code, docs, screenshots, or test fixtures.

## Phase C Journal Creation Contract

Status: gap confirmed with approved frontend fallback.

The active frontend supports journal creation through the explicit browser-safe `tradingclaw-journal-entries` localStorage fallback. Active backend API contracts do not include a journal creation endpoint, and backend documentation classifies `trade_journals`, `user_psychology_logs`, and `tutor_reports` as future tutor/coaching scope rather than active persistence.

Phase C therefore keeps journal creation local-only, opens the existing form in a modal, and does not remove the fallback or introduce ad hoc HTTP clients.

Required backend contract before replacing the fallback:

- Authenticated `GET /api/v1/journal/entries` endpoint returning only the current user's entries.
- Authenticated `POST /api/v1/journal/entries` endpoint accepting date, symbol, trade type, prices, PnL, emotion, outcome, notes, tags, and attachments metadata.
- Authenticated `PATCH /api/v1/journal/entries/{id}` and `DELETE /api/v1/journal/entries/{id}` endpoints with ownership enforcement.
- Storage contract for attachments, if enabled, including file size, MIME allowlist, signed URL behavior, and retention.
- Sanitized tutor/coaching integration that never persists provider secrets, prompt payloads, auth tokens, or exchange credentials in journal records.

Security note: Phase C does not store secrets in journal localStorage. The fallback is limited to user-entered journal content and existing browser-safe UI data.

## Phase G1 Backend Frontend API Gap Audit

Status: audit complete for the contracts that block broad data integration in Phases D, E, and F.

This audit is documentation-only. It does not change frontend code, backend code, database schema, mock-data behavior, ML behavior, order behavior, or trading mode. It was run before Phase D Market, Phase E Dashboard, and Phase F ML work so those phases do not rely on assumed backend behavior.

Evidence reviewed:

- Frontend shared contracts and clients: `src/web/src/lib/api-contracts.ts`, `src/web/src/lib/api-client.ts`, `src/web/src/lib/websocket-client.ts`.
- Market frontend: `src/web/src/features/market/api.ts`, `sandbox-api.ts`, `market-stream.ts`, `hooks/use-candles.ts`, `hooks/use-market-stream.ts`, `hooks/use-sandbox.ts`, `components/market-workspace.tsx`, `components/symbol-info-bar.tsx`, `components/price-ticker-bar.tsx`, `components/order-panel.tsx`.
- Dashboard frontend: `src/web/src/features/dashboard/dashboard-api.ts`, `components/market-trend.tsx`, `components/market-overview.tsx`, dashboard mock candle usage.
- Credentials frontend: `src/web/src/features/settings/credentials-api.ts`.
- Reports and ML-adjacent frontend: `src/web/src/features/reports/api/reports-api.ts`, `reports-mock-data.ts`.
- Bots and Journal frontend: `src/web/src/features/bots/bot-simulations-api.ts`, `src/web/src/features/bots/api.ts`, `src/web/src/features/journal/journal-storage.ts`, `src/web/src/features/journal/index.tsx`.
- Backend active route registration: `src/apps/main.py`.
- Backend active routes and schemas: `src/apps/api/routes/market_data.py`, `binance_sandbox.py`, `credentials.py`, `monitor.py`, `bots.py`, `ws_market.py`, `src/apps/schemas/market_data.py`, `binance_sandbox.py`, `credentials.py`, `bot_engine.py`.
- Backend services: `src/apps/services/market_data_service.py`, `websocket_manager.py`, `monitor_service.py`, `credential_service.py`.
- Backend docs: `docs/backend/api/endpoints.md`, `docs/backend/api/data-contracts.md`, `docs/backend/api/websocket.md`, `docs/backend/architecture/ml-models.md`, `docs/backend/deployment/ml-service-deployment.md`.

### Active Backend Contracts Found

| Contract | Active endpoint or source | Current status |
| --- | --- | --- |
| Backend health | `GET /health` | Active public health contract. Usable for app shell connection state. |
| Market candle history | `GET /api/v1/market-data/{provider}/ohlcv/{symbol}` and `GET /api/v1/candles` | Active for basic OHLCV. Contract needs one canonical frontend path before Phase D expansion. |
| Market ticker | `GET /api/v1/market-data/{provider}/ticker/{symbol}` | Active for current price, 24h change, volume, high, low. |
| Symbol assets | `GET /api/v1/market-data/{provider}/assets` | Active but thin. Returns symbol, base asset, quote asset, provider only. |
| Market stream | `WS /ws/market/{symbol}` | Active public ticker stream with ping frames and polling fallback. Does not stream candles, order book, recent trades, or funding. |
| Sandbox balances | `GET /api/v1/balances` | Active authenticated Binance Testnet balance contract. |
| Sandbox order placement | `POST /api/v1/orders` | Active authenticated Binance Testnet Spot Market or Limit order contract only. Live, margin, futures, leverage, stop, OCO, trailing stop, and withdrawal fields are rejected. |
| Credential list and upsert | `GET /api/v1/credentials`, `GET/PUT/DELETE /api/v1/credentials/{exchange_name}` | Active authenticated encrypted storage with masked responses. |
| Credential verify | `POST /api/v1/credentials/{exchange_name}/verify` | Active but namespace-only. It does not validate key capability through a balance call. |
| Bot simulations | `POST/GET /api/v1/bots/simulations`, `GET/POST /api/v1/bots/simulations/{id}`, ticks, stop | Active in-memory simulation contract. Not durable bot persistence. |
| Monitor status | `GET /api/v1/monitor/status` | Active for simulation counts and component health. No portfolio fields. |
| Monitor alerts | `GET /api/v1/monitor/alerts` | Active for simulation alerts only. Not a general alert center. |
| Tutor explain | `POST /api/v1/tutor/explain` | Active deterministic tutor contract. Not ML-backed coaching. |
| ML service | Separate service endpoints documented in `docs/backend/deployment/ml-service-deployment.md` | Deployed/planned outside main backend. No active main-backend mediated ML routes found. |

### Prioritized Contract Table

| Priority | Frontend need | Current frontend implementation | Current backend endpoint if exists | Missing endpoint or schema | Risk | Recommended phase |
| --- | --- | --- | --- | --- | --- | --- |
| P0 | Market asset selector with supported assets, last price, change, funding rate, and precise symbol metadata | `SymbolSearch` and `MarketWorkspace` use static `defaultSymbols` and `ALL_SYSTEM_SYMBOLS`; `SymbolInfoBar` and `PriceTickerBar` fetch ticker data separately | `GET /api/v1/market-data/{provider}/assets`, `GET /api/v1/market-data/{provider}/ticker/{symbol}` | Asset metadata schema needs icon or icon key, display name, status, min quantity, step size, tick size, supported timeframes, quote precision, and funding rate availability. A batch ticker or asset-summary endpoint is needed to avoid one request or stream per symbol. | High: Phase D asset selector will otherwise mix static symbols with partial live ticker state and cannot validate order quantities correctly. | Phase D |
| P0 | Market order book | No active frontend order book contract found | None found in active backend routes | Add read-only sandbox-safe `GET /api/v1/market-data/{provider}/order-book/{symbol}` with depth, bid/ask levels, timestamp, source, and unavailable states. | High: Binance-style workspace expects market depth; mock depth would mislead users. | Phase D |
| P0 | Recent trades | No active frontend recent-trades contract found | None found in active backend routes | Add read-only sandbox-safe `GET /api/v1/market-data/{provider}/trades/{symbol}` with trade id, price, quantity, side if available, time, and source. | Medium: blocks trade tape and realistic market context. | Phase D |
| P0 | Funding rate | Requested in asset selector, but current frontend has no real field | None found in active backend routes; current Binance Spot Testnet contracts do not expose futures funding | Decide whether funding is out of scope for Spot-only UI or add a futures-data read-only endpoint. If unavailable, frontend must show an explicit unavailable state, not mock funding. | High: funding rate is futures-specific and can imply unsupported trading mode. | Phase D |
| P0 | Live market stream for chart workspace | `useMarketStream` consumes ticker frames only. `PriceTickerBar`, `SymbolInfoBar`, and selected workspace can open overlapping ticker streams. | `WS /ws/market/{symbol}` streams ticker-shaped payloads and ping frames | Need explicit stream ownership rules and, if Phase D needs live candles, either candle delta frames or frontend-side candle aggregation rules. Add stream error/status frame contract if the UI displays connection health. | High: without stream discipline, Phase D can create duplicate subscriptions and chart stutter. | Phase D |
| P0 | Order log and trade log | `OrderPanel` shows balances and can submit sandbox orders, but no durable order history list is available | `POST /api/v1/orders` exists. `GET /api/v1/orders` is documented as future/planned only | Add `GET /api/v1/orders` or `GET /api/v1/sandbox/orders` for current user's sandbox order records, with status, fills, created time, source, and pagination. Decide persistence store before frontend log UI removes local-only state. | High: order panel cannot show trustworthy order/trade history after submission or reload. | Phase D |
| P0 | Credential selection for order panel | `useSandboxBalances` reads default Binance Testnet balance; `OrderPanel` does not select a credential | Credentials list exists; sandbox balances are bound internally to `binance_testnet` | Add a selected credential/account contract or state that maps a credential to balance/order calls. Include disabled/disconnected/invalid states and avoid raw secrets in responses. | High: users cannot tell which credential/account backs an order form. | Phase D |
| P0 | Credential validation with get-balance | Frontend lists, rotates, and deletes credentials through shared API client; status is mapped from DTO metadata if present | `POST /api/v1/credentials/{exchange_name}/verify` exists, but only validates namespace. `GET /api/v1/balances` validates Binance Testnet credentials indirectly | Add backend credential validation that performs provider capability checks, preferably balance for `binance_testnet`, returns connected, invalid, timeout, insufficient permission, disabled, and checked_at. Raw keys must never be returned. | High: "Connected" is unsafe unless it reflects a real provider call. | Phase D, before credential-dependent order UX |
| P1 | Periodic credential check | No periodic status contract in frontend API layer | None found beyond namespace-only verify and balance endpoint | Add `GET /api/v1/credentials/status` or include status and checked_at on credential list responses. Define check cadence, cache duration, and backend timeout behavior. | Medium: stale credential state causes confusing order and balance failures. | Phase D or Phase E |
| P0 | Dashboard portfolio summary and portfolio value trend | `dashboard-api.ts` maps an optional `portfolio` field from monitor status; dashboard components show unavailable state when missing | `GET /api/v1/monitor/status` returns simulation status and components only | Add `portfolio` schema or a dedicated `GET /api/v1/dashboard/portfolio` endpoint with total value, base currency, change percent, trend points, data source, and stale/unavailable state. | High: Phase E cannot replace mock/empty portfolio UI without a real data source. | Phase E |
| P0 | BTCUSDT market trend and forecast | `MarketTrend` uses real ticker for price if available, but AI prediction, signal, and news are hardcoded in `aiMockData` | Ticker and OHLCV exist; no forecast, news, or sentiment endpoint in main backend | Split the contract: use ticker/OHLCV for market trend now, and keep forecast/news/sentiment unavailable until ML/news endpoints exist. Do not label mock predictions as real AI output. | High: current prediction/news labels can overstate unsupported ML/news capability. | Phase E for price trend, Phase F for forecast/news |
| P1 | Recent alerts | Dashboard uses `GET /api/v1/monitor/alerts` through `dashboard-api.ts` | `GET /api/v1/monitor/alerts` exists | Contract is simulation-alert-only. A broader alert-center contract is needed if Dashboard should show exchange, credential, ML, or system alerts. | Medium: Phase E can use simulation alerts but must label scope. | Phase E |
| P1 | Bot status | Dashboard uses monitor status and bots feature uses bot simulations | `GET /api/v1/monitor/status`, `/api/v1/bots/simulations` active | Current store is in-memory. Add durable bot persistence if dashboard status must survive backend restart or reflect user-created bot records. | Medium: acceptable for simulation view, weak for portfolio-level dashboard. | Phase E |
| P0 | Kronos forecast | Reports derive `predictedPrice` from historical candle close. Mock data has explicit Kronos-like labels when mock mode is enabled. | Separate ML service documents `POST /predict/kronos`; no main backend route found | Add backend-mediated endpoint such as `POST /api/v1/ml/kronos/forecast` or `GET /api/v1/ml/forecast?symbol=&interval=`, with server-side ML API key, timeout, validation, and user-safe response. | High: frontend must not call ML service directly or store ML keys. | Phase F |
| P0 | FinBERT sentiment | Reports return empty sentiment in real mode; dashboard `MarketOverview` hardcodes news and FinBERT scores | Separate ML service documents `POST /sentiment/finbert`; no main backend route found | Add backend-mediated sentiment endpoint and a source contract for news/text inputs. Define cache behavior, neutral/unavailable states, and no raw text logging policy. | High: current FinBERT labels are mock/static unless backend-mediated sentiment exists. | Phase F |
| P0 | Isolation Forest anomaly detection | Reports map monitor alerts to anomaly events as a stand-in | Separate ML service documents `POST /anomaly/isolation-forest`; no main backend route found | Add backend-mediated anomaly endpoint with validated features, model version, score, threshold, result, explanation-safe fields, and unavailable states. | High: monitor alerts are not anomaly-model output. | Phase F |
| P0 | Backend-mediated ML calls only | Frontend has no direct ML service client, which is correct | No main backend ML router registered in `src/apps/main.py` | Add server-side ML client configured by server-only environment variables. Do not expose ML base URL or API key through `VITE_*`, responses, logs, screenshots, tests, or docs. | High: direct browser calls would leak ML credentials and bypass auth/rate policy. | Phase F |
| P1 | Journal persistence | `journal-storage.ts` uses `tradingclaw-journal-entries` localStorage fallback | No journal backend route found | Add authenticated CRUD endpoints and ownership checks before removing local fallback. | Medium: local-only is acceptable as documented fallback, but not multi-device or durable. | Phase C follow-up or Phase G2 |
| P1 | Bot creation and persistence | Bot creation modal creates simulation requests through `/bots/simulations`; listing uses simulation endpoints | `/api/v1/bots/simulations` active | Add durable bot definitions if "bot" becomes more than an in-memory simulation. Keep all execution sandbox-only unless separately planned. | Medium: current Phase C behavior is valid for simulation, not persistent bot management. | Phase E or Phase G2 |
| P1 | Simulation status API | Bots and dashboard use active simulation APIs | `/api/v1/bots/simulations`, `/api/v1/monitor/status` active | Add pagination/filtering if simulation count grows; add durable status if needed after backend restart. | Low to medium: not blocking Phase D, but affects Phase E reliability. | Phase E |

### Phase D Market Blocking Gaps

Phase D can proceed only as a UI restructuring around existing basic contracts unless these gaps are accepted as explicit disabled/unavailable states:

- P0: Asset selector data is incomplete. `assets` lacks icon/display metadata, precision, min quantity, step size, tick size, supported intervals, funding availability, and batch last-price/change support.
- P0: Funding rate is not supported by current Spot/Testnet backend contracts. The UI must either omit funding or label it unavailable until a read-only futures data contract is approved.
- P0: Order book and recent trades endpoints are missing.
- P0: Market stream is ticker-only. Live candle updates, stream health frames, and subscription ownership rules are not defined.
- P0: Order log/trade log endpoint is missing. Current `POST /api/v1/orders` returns only the submitted sandbox order response.
- P0: Credential selection and validated connected state are not defined for the order panel. Namespace-only verify is insufficient.

Phase D can safely reuse:

- `GET /api/v1/market-data/binance/ohlcv/{symbol}` for basic historical candles.
- `GET /api/v1/market-data/binance/ticker/{symbol}` and `WS /ws/market/{symbol}` for price/ticker state.
- `GET /api/v1/balances` and `POST /api/v1/orders` for authenticated Binance Testnet sandbox actions only.

### Phase E Dashboard Blocking Gaps

Phase E can integrate partial real data, but the requested dashboard cannot be fully real until these gaps are closed:

- P0: Portfolio summary/value/trend is absent from active backend schemas. `MonitorStatusResponse` contains simulation counts, components, and timestamp only.
- P0: BTCUSDT trend can use real ticker/OHLCV, but prediction, news, and sentiment are static/mock unless Phase F contracts exist.
- P1: Recent alerts are simulation-only. They should be labeled as bot simulation alerts unless a general alert-center contract is added.
- P1: Bot status is active but in-memory. It does not represent durable bot inventory after backend restart.

Phase E can safely reuse:

- `GET /health` for backend connection status.
- `GET /api/v1/monitor/status` for backend component status and simulation counts.
- `GET /api/v1/monitor/alerts` for simulation alerts.
- `GET /api/v1/market-data/binance/ticker/BTCUSDT` or OHLCV for non-ML BTCUSDT trend.

### Phase F ML Blocking Gaps

Phase F is blocked for production-like integration until the main backend mediates ML service calls:

- P0: No main backend ML routes are registered in `src/apps/main.py`.
- P0: Kronos, FinBERT, and Isolation Forest exist only as external ML service contracts in `docs/backend/deployment/ml-service-deployment.md`.
- P0: The frontend must not call ML service endpoints directly, must not use ML API keys, and must not expose ML base URLs or credentials through `VITE_*`.
- P0: Reports currently derive forecast/anomaly views from candles, monitor alerts, bot simulations, or explicit mock fixtures. These fallbacks must remain until real ML endpoints exist.
- P1: News/text sourcing for FinBERT is not defined in the active backend. Sentiment should remain empty/unavailable in real mode until a sanitized backend source exists.

Recommended backend-mediated ML surface before Phase F frontend work:

- `GET /api/v1/ml/status`: summarized model health and availability without exposing ML service URL or API key.
- `POST /api/v1/ml/kronos/forecast`: accepts symbol/interval/history window or validated candle inputs and returns prediction bands with model metadata.
- `POST /api/v1/ml/finbert/sentiment`: accepts backend-approved text/news references and returns sentiment score, label, model metadata, and cache state.
- `POST /api/v1/ml/isolation-forest/anomaly`: accepts validated feature windows and returns anomaly score, threshold, flag, model metadata, and explanation-safe fields.

### Mock Data Removal Policy

Do not remove mock or fallback data only because a UI surface looks unrealistic. Remove or suppress a fallback only after a real backend/database/API replacement exists and has been validated through shared frontend clients.

Current fallback inventory from this audit:

- Market sandbox mock balances/orders are gated by `VITE_ENABLE_MOCKS === "true"` in `src/web/src/features/market/sandbox-api.ts`. Keep until sandbox backend is required in all environments.
- Reports mock data is gated by `VITE_USE_MOCK_DATA === "true"` in `src/web/src/features/reports/api/reports-api.ts`. Keep until backend-mediated ML endpoints exist.
- Journal entries use documented browser-safe localStorage fallback in `src/web/src/features/journal/journal-storage.ts`. Keep until authenticated journal CRUD exists.
- Dashboard `MarketTrend` and `MarketOverview` contain static prediction/news/sentiment content. Phase E should either replace only the fields backed by market endpoints or label unsupported AI/news fields unavailable. Do not silently treat static values as real.
- Dashboard chart mock candles should remain an unavailable/fallback state until a real dashboard portfolio or selected-market trend source is wired through a backend contract.

### Security and Trading Safety Constraints

- No real-money trading should be enabled by this audit or by dependent UI phases.
- `POST /api/v1/orders` is Binance Testnet sandbox-only. Do not expand frontend copy or behavior beyond sandbox/demo trading unless a later reviewed plan changes backend safety gates.
- Do not hardcode API keys, Supabase reset URLs, ML service keys, backend URLs, provider keys, exchange credentials, or credential data into frontend source.
- Do not store provider, ML, exchange, or auth secrets in `localStorage` or `sessionStorage`.
- All frontend HTTP calls for future phases must continue through the shared API client. Market sockets should continue through the shared WebSocket client.
- Raw API secrets must not appear in API responses, toasts, logs, docs, tests, screenshots, or browser QA artifacts.

### Recommended Next Implementation Phase

The database schema persistence audit is now captured in `docs/design/database-schema-persistence-audit.md`.

Recommended exact next phase: Phase G2, database migration design and backend contract specification. That phase should approve migrations and service contracts for credential validation status, sandbox order history and fills, portfolio balances and snapshots, durable bot simulations, persistent notifications, and backend-mediated ML result records before broad real-data UI integration begins.

Phase D Market should not start broad real-data UI work until these Phase G2 items are approved:

1. Market asset summaries with metadata, last price, change, trading rules, and explicit funding availability.
2. Read-only order book and recent trades, or a documented on-demand and short-lived cache policy.
3. Credential validation based on a real provider capability check, such as Binance Testnet balance retrieval.
4. Sandbox order history, fills, and order status events, or a clearly disabled order-log state.
5. Market stream ownership rules and, if needed, candle delta frames or frontend-side candle aggregation rules.

Phase E Dashboard should not claim fully real data until portfolio snapshot writers, bot persistence, persisted sandbox activity, and persistent alert or notification state are approved.

Phase F ML should not start frontend integration until main-backend ML gateway routes and persistence for Kronos forecasts, FinBERT sentiment, and Isolation Forest anomaly records are approved. The frontend must not call ML service endpoints directly or handle ML API keys.

If backend work is not approved next, the safe frontend-only alternative is to implement Phase D UI with explicit unavailable states for order book, recent trades, funding, order logs, and credential validation, while retaining existing OHLCV, ticker, balance, and sandbox order contracts. That alternative should not remove mocks or claim real coverage for unsupported data.

## Phase G2 Market Contract Specification

Status: specification complete, implementation not started.

The Phase G2 Market contract specification is captured in `docs/design/phase-g2-market-contract-spec.md`. It converts the Phase G1 API gaps and database persistence audit into an implementation-ready backend contract package for Phase D Market.

Approved design decisions:

- Credential `connected` status must require a real provider capability check. For `binance_testnet`, the first approved check is account balance retrieval.
- Credential state must support `unknown`, `connected`, `invalid`, `timeout`, `insufficient_permission`, `disabled`, and `error`.
- Credential responses may expose only safe status metadata, timestamps, sanitized messages, and safe capability metadata.
- `POST /api/v1/orders` remains the single sandbox order submission path. Phase G2 does not introduce a second trading path.
- Sandbox order history, fills, and status events require durable persistence before Phase D can show real order and trade logs.
- Asset selector data should come from a batch asset summary contract that includes symbol metadata, ticker fields, trading rules, and explicit funding support state.
- Funding is explicitly unsupported for current Binance Spot Testnet scope. The UI must not display a numeric funding rate unless a real funding source is added later.
- Order book and recent trades should be read-only, on-demand backend endpoints. They should not be persisted unless a later performance review justifies short-lived caching or retention.
- Current `WS /ws/market/{symbol}` remains ticker-only for Backend D0.1. Phase D should use one workspace-owned stream per selected symbol and suppress repeated warning toasts in favor of controlled stream state.

Recommended next implementation phase: Backend D0.1, not Phase D frontend. Backend D0.1 should implement the approved G2 contracts before the Market UI claims real credential, order-log, trade-log, asset-summary, order-book, recent-trades, or stream-health coverage.

Remaining blocker if Backend D0.1 is not approved:

- Phase D frontend may restructure the Market workspace only with explicit unavailable or disabled states for credential validation, order logs, trade logs, funding, order book, and recent trades. It must not remove mocks or present unsupported data as real.

## Backend D0.1 Implementation Update

Date: 2026-06-07

Backend D0.1 has implemented the minimum backend contract set that this audit identified as blocking Phase D Market real-data wiring:

| Frontend need | Backend D0.1 status | Remaining frontend responsibility |
| --- | --- | --- |
| Credential validation with real capability check | Implemented `POST /api/v1/credentials/{exchange_name}/validate`; `binance_testnet` validation calls account balance retrieval before setting `connected` | Call through the shared API client, show disabled/error/timeout states, and never expose secrets |
| Credential disabled state | Implemented `PATCH /api/v1/credentials/{exchange_name}/state`; disabled credentials cannot validate, fetch balances, or place sandbox orders | Disable dependent order/balance UI when `enabled=false` or `connection_status=disabled` |
| Sandbox order log and trade log | Implemented persistence behind `POST /api/v1/orders`, plus `GET /api/v1/orders` and `GET /api/v1/orders/{order_id}` | Replace local-only order log state only after the deployed environment has migration `005` applied |
| Order fills and status timeline | Implemented `order_fills` and `order_status_events` tables with owner-scoped API detail response | Render fills and sanitized events without provider raw payload assumptions |
| Asset selector summaries and trading rules | Implemented `GET /api/v1/market-data/{provider}/asset-summaries` | Use backend trading rules for pre-validation, while backend remains authoritative |
| Funding rate | Explicitly unsupported/null for Binance Spot Testnet | Display unsupported state, not a numeric rate |
| Order book | Implemented read-only `GET /api/v1/market-data/{provider}/order-book/{symbol}` | Treat as volatile on-demand data |
| Recent trades | Implemented read-only `GET /api/v1/market-data/{provider}/trades/{symbol}` | Treat as volatile on-demand data |
| Market stream ownership | Documented ticker-only stream rules remain active | Use one workspace-owned ticker stream per selected symbol and REST for book/trades/candles |

Updated blockers:

- Phase D is no longer blocked by missing backend contracts for credential status, sandbox order history, fills, status events, asset summaries, order book, or recent trades.
- Phase D remains blocked in any environment where `src/db/005_market_phase_d_contracts.sql` has not been applied.
- Funding remains unsupported for Spot Testnet. Any futures funding UI requires a separate approved read-only futures data contract.
- Mock-data removal remains a separate implementation decision and should only happen after each deployed backend source is verified.

Recommended exact next phase: Phase D Market frontend redesign using Backend D0.1 contracts. Do not start Dashboard real data, ML integration, provider backend, database schema changes, or live trading.

## Phase E0 Dashboard Backend/Data Preparation Update

Date: 2026-06-07

Phase E0 implemented authenticated backend dashboard contracts without starting
the Dashboard frontend redesign:

| Dashboard need | Phase E0 backend status | Remaining frontend responsibility |
| --- | --- | --- |
| Portfolio summary/value | Implemented `GET /api/v1/dashboard/portfolio`, reading current-user `portfolio_snapshots.total_value_usd` when rows exist | Render `state=unavailable` and `portfolio_snapshot_writer_missing` until a snapshot writer produces data |
| Portfolio value history | Implemented `GET /api/v1/dashboard/portfolio/history`, reading owner-scoped snapshot points | Show unavailable/empty history state when no points exist |
| BTCUSDT market trend | Implemented `GET /api/v1/dashboard/market-trend/{symbol}` using existing Binance ticker and OHLCV contracts | Replace Dashboard market trend mocks only for ticker/OHLCV-backed fields |
| AI prediction, news, sentiment, ML | Marked unavailable in dashboard responses | Do not display mock/static AI/news/ML values as real data before Phase F |
| Bot status | Implemented `GET /api/v1/dashboard/bot-status` over current-user `SimulationStore` counts | Label as in-memory simulation status, not durable bot inventory |
| Recent alerts | Implemented `GET /api/v1/dashboard/alerts` over current-user simulation/system alerts | Do not present as a persistent notification center |
| Recent sandbox activity | Implemented `GET /api/v1/dashboard/recent-activity` over D0.1 sandbox order history | Render Binance Spot Testnet sandbox activity only |
| Backend/component status | Implemented `GET /api/v1/dashboard/status` with connected/degraded/unavailable components | Use the status contract for Dashboard status widgets |

Updated blockers:

- Portfolio contracts are available, but portfolio values remain unavailable in
  environments without `portfolio_snapshots.total_value_usd` rows.
- The active backend still lacks a portfolio snapshot writer and asset-level
  portfolio valuation pipeline.
- Bot dashboard data remains in-memory simulation state and is not durable
  inventory.
- Alerts remain simulation/system alerts and are not persistent notifications.
- ML, AI prediction, news, and sentiment remain unavailable until a later
  backend-mediated Phase F contract is approved.

Recommended exact next phase: Phase E1 Dashboard frontend real-data integration
using Phase E0 dashboard contracts. Do not implement ML, provider backend,
Supabase Auth changes, portfolio writers, bot persistence, notification
persistence, mock removal beyond verified dashboard fields, or live trading in
Phase E1.

## Phase F0 Backend-Mediated ML Gateway Update

Date: 2026-06-07

Phase F0 implemented authenticated main-backend ML gateway contracts without
starting frontend ML integration, Dashboard ML widgets, Market ML signal UI,
Reports redesign, provider backend, Supabase Auth changes, database migrations,
mock removal, or live trading:

| ML need | Phase F0 backend status | Remaining frontend responsibility |
| --- | --- | --- |
| ML service status | Implemented `GET /api/v1/ml/status` with sanitized gateway and model availability states | Use only main-backend status. Do not call the external ML service from browser code |
| Kronos forecast | Implemented `POST /api/v1/ml/kronos/forecast` over validated symbol, interval, horizon, and candle input | Present as model output, not trading advice |
| FinBERT sentiment | Implemented `POST /api/v1/ml/finbert/sentiment` over bounded text input | Do not echo raw text or claim news sourcing until a backend news contract exists |
| Isolation Forest anomaly | Implemented `POST /api/v1/ml/isolation-forest/anomaly` over finite feature vectors | Label feature source and unavailable states clearly |
| Secret handling | ML service URL, service key, protected request header, and raw upstream payloads remain server-side only | Add no `VITE_*` ML service variables and no direct ML service client |

Updated blockers:

- Phase F0 closes the main-backend route mediation gap for Kronos, FinBERT,
  and Isolation Forest.
- ML result persistence remains unavailable. No model run, forecast,
  sentiment, or anomaly record tables were added.
- Frontend Reports, Dashboard, and Market still must not display ML outputs as
  real until a later frontend phase consumes these backend contracts through
  the shared API client.
- News/text sourcing for FinBERT remains undefined beyond caller-provided safe
  text.

Recommended exact next phase: Phase F1 frontend ML integration using the
Phase F0 main-backend routes only. Do not implement database ML persistence,
provider backend, Supabase Auth changes, direct frontend ML service calls,
broad mock removal, or live trading in Phase F1.

## Phase F2 ML Gateway Production-Readiness Update

Date: 2026-06-08

Phase F2 is a validation and planning close-out for the Phase F0 and Phase F1
ML work. It does not approve new backend routes, database migrations, provider
backend, Supabase Auth changes, ML result persistence, broad mock removal, or
live trading.

Readiness decisions:

- Frontend ML calls remain restricted to the main backend `/api/v1/ml/*`
  routes through the shared API client.
- Dashboard can show only the backend-mediated ML gateway status.
- Market Signal tab can show Kronos and Isolation Forest responses only when
  the backend returns typed success states.
- Reports can show backend-mediated Kronos and Isolation Forest results in real
  mode. It must show explicit unavailable/error states otherwise.
- Reports FinBERT sentiment remains unavailable in real mode because no
  backend-approved sanitized text or news source exists for that surface.
- Report mock fixtures remain allowed only for explicit mock mode. They must
  not be used as silent fallback in normal runtime.

Controlled mock-removal gate:

- `T091` remains incomplete. Removing `reports-mock-data.ts` or broad report
  mock paths requires a later explicit approval after real-mode success,
  unavailable, and error states pass browser QA.
- FinBERT mock removal requires an approved backend news/text source. A route
  alone is not enough because Reports must not invent raw text or news input.
- Persistent ML history requires a separate migration and RLS phase before
  historical report data can be treated as durable model output.

## Phase F3 ML Persistence Design Update

Date: 2026-06-08

Phase F3 defines the durable ML history plan without implementing it. The
design is captured in `docs/design/phase-f3-ml-persistence-design.md`.

Readiness decisions:

- Durable ML history should use dedicated tables for model runs, Kronos
  forecasts, FinBERT sentiment results, and Isolation Forest anomaly events.
- Existing public market-intelligence tables such as `signals`,
  `signal_explanations`, `news_articles`, and `market_sentiment` should not be
  used for user-private ML outputs because their current read model is broader
  than user-owned history requires.
- Frontend history consumption should use future authenticated main-backend
  endpoints under `/api/v1/ml/*`, not direct database access and not the
  external ML service.
- FinBERT report sentiment remains unavailable until the backend implements an
  approved sanitized text or news source policy.
- Report mock removal remains blocked. `T091` must not proceed until durable ML
  history endpoints exist, tests pass, and browser QA proves real, empty,
  unavailable, stale, error, and explicit mock-mode states.

Future-only backend contract plan:

- `GET /api/v1/ml/history/runs`
- `GET /api/v1/ml/kronos/forecasts`
- `GET /api/v1/ml/finbert/sentiment`
- `GET /api/v1/ml/isolation-forest/anomalies`

These endpoints are not active in Phase F3.

## Phase F4 ML Persistence Migration Update

Date: 2026-06-08

Phase F4 adds the ML result persistence schema in
`src/db/006_ml_result_persistence.sql`. It is a database migration only. No
frontend route, backend repository, backend history route, gateway persistence
write, report mock removal, provider backend change, Supabase Auth change, or
live-trading behavior is implemented by Phase F4.

Frontend readiness decisions:

- Durable ML history remains unavailable to the frontend until backend
  repositories and authenticated history routes are implemented.
- The current Phase F0 gateway routes remain transient response contracts.
- Reports must keep explicit mock-mode fallbacks and real-mode unavailable,
  empty, stale, and error states.
- FinBERT report sentiment remains blocked until backend-approved source
  ingestion and sanitized source references are wired through history routes.
- Browser code still must not call external ML service URLs or handle ML
  secrets.

Future-only routes remain unchanged:

- `GET /api/v1/ml/history/runs`
- `GET /api/v1/ml/kronos/forecasts`
- `GET /api/v1/ml/finbert/sentiment`
- `GET /api/v1/ml/isolation-forest/anomalies`

These endpoints are not active in Phase F4.

## Phase F5 ML History Read Route Update

Date: 2026-06-08

Phase F5 implements authenticated backend read contracts for the Phase F4 ML
persistence tables. The active routes are:

- `GET /api/v1/ml/history/runs`
- `GET /api/v1/ml/kronos/forecasts`
- `GET /api/v1/ml/finbert/sentiment`
- `GET /api/v1/ml/isolation-forest/anomalies`

Frontend readiness decisions:

- The frontend can now plan a Phase F6 ML history integration against typed
  main-backend routes instead of direct Supabase reads or external ML service
  calls.
- History responses distinguish `available`, `empty`, and `unavailable`, and
  include stale metadata for expired rows when `include_expired=true`.
- History routes enforce public-market versus user-private scope from the
  Supabase JWT and do not expose `user_id` in responses.
- FinBERT history exposes hashes, source references, sanitized title/snippet
  metadata, labels, scores, and probabilities only. It does not return raw
  text.

Remaining blockers:

- Phase F5 keeps Phase F0 gateway calls transient by default. No gateway route
  writes ML result history yet.
- Report mock removal remains blocked until frontend history surfaces consume
  these routes, browser QA proves real/empty/unavailable/stale/error states,
  and a later approval explicitly permits removing report mock fixtures.
- FinBERT report sentiment still requires an approved sanitized source or news
  ingestion path before Reports can replace its unavailable state with real
  persisted sentiment.
- No frontend code, provider backend, Supabase Auth change, broad mock removal,
  or live trading behavior is included in Phase F5.

Recommended exact next phase: Phase F6 only, frontend ML history integration
using the Phase F5 history routes through the shared frontend API client. Do
not implement gateway persistence writes, report mock removal, provider
backend, Supabase Auth changes, raw FinBERT source storage, or live trading in
Phase F6.
