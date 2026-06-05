# Feature Specification: Unified Binance Sandbox Integration & Legacy API Migration

**Feature Branch**: `006-binance-sandbox-migration`

**Created**: 2026-05-29

**Status**: Draft

**Input**: User description: "Unified Binance Sandbox Integration & Legacy API Migration. Migrate legacy Binance and VN Direct APIs into a unified python-binance service. The service must only communicate with Binance Testnet at https://testnet.binance.vision. Real trading must be disabled by default with LIVE_TRADING_ENABLED=false. Core behavior includes historical candle data, candle viewing, and virtual Market and Limit orders using virtual funds. Expose GET /candles, GET /balances, POST /orders with comprehensive request/response models and OpenAPI documentation. Create a localized Bruno API testing collection with local environment variables."

---

## User Scenarios & Testing

### User Story 1 - View Binance Testnet Candles (Priority: P1)

A developer or frontend client requests historical candles for a Binance symbol and receives normalized candle data from the Binance Testnet only. The response is suitable for chart rendering, table display, and Bruno/manual inspection without exposing raw provider arrays.

**Why this priority**: Candle retrieval is the read-only foundation for validating the sandbox service. It can be delivered and tested before account or order flows, and it provides immediate evidence that the legacy market-data path has moved to the Testnet boundary.

**Independent Test**: Call `GET /api/v1/candles?symbol=BTCUSDT&interval=1h&limit=20`. Verify the response returns ordered candle objects, marks the source as Binance Testnet, and no request is made to Binance mainnet or VN Direct.

**Acceptance Scenarios**:

1. **Given** the backend is running, **When** a client requests candles for `BTCUSDT` with interval `1h` and limit `20`, **Then** the response contains exactly the requested normalized candle fields and identifies `https://testnet.binance.vision` as the external source.
2. **Given** a client requests candles with a supported symbol and interval, **When** Binance Testnet responds successfully, **Then** candles are returned in chronological order with open time, close time, open, high, low, close, volume, and trade count.
3. **Given** a client requests an unsupported interval or invalid limit, **When** the request is validated, **Then** the API returns a structured validation error that is visible in OpenAPI and Bruno.
4. **Given** legacy Binance OHLCV consumers still call the previous market-data path, **When** that compatibility path is used during migration, **Then** the request is served by the unified sandbox service or mapped to the same candle response contract.
5. **Given** legacy VN Direct market-data consumers call a VN Direct path, **When** that request reaches the backend, **Then** the backend returns a documented migration response and does not call VN Direct or any non-Testnet provider.

---

### User Story 2 - View Virtual Sandbox Balances (Priority: P1)

An authenticated user views available and locked balances for the Binance sandbox account used by TradingClaw. The balances represent virtual Testnet funds only and cannot be confused with live exchange balances.

**Why this priority**: Order simulation needs a visible source of virtual funds. Balance visibility is also the primary user-facing proof that the feature is sandbox-only.

**Independent Test**: Authenticate with a Supabase JWT, call `GET /api/v1/balances`, and verify that the response lists virtual assets with free, locked, and total amounts. Verify that no raw API key, secret key, or mainnet balance appears in the response.

**Acceptance Scenarios**:

1. **Given** an authenticated user has a configured Binance Testnet account, **When** the user calls `GET /api/v1/balances`, **Then** the response returns virtual balances for that sandbox account only.
2. **Given** no Binance Testnet credentials or virtual account configuration exists for the user, **When** the user calls `GET /api/v1/balances`, **Then** the API returns a clear setup-required error without attempting mainnet or VN Direct fallback.
3. **Given** the Binance Testnet balance endpoint is unavailable, **When** the user requests balances, **Then** the API returns a structured provider-unavailable response and does not switch to any live endpoint.
4. **Given** the user receives a balance response, **When** they inspect the payload, **Then** every asset includes `asset`, `free`, `locked`, `total`, `source`, and `updated_at`, with no secret material.

---

### User Story 3 - Place Virtual Market and Limit Orders (Priority: P1)

An authenticated user places a Market or Limit order through the sandbox order endpoint. The request uses virtual funds and may only reach Binance Testnet. The order response clearly shows sandbox mode, order status, requested quantity, executed quantity when available, and the balance impact.

**Why this priority**: The feature is not complete unless users can exercise the order flow in a safe environment. Market and Limit orders cover the minimum order types needed for realistic sandbox testing.

**Independent Test**: Call `POST /api/v1/orders` with a Market buy order and then with a Limit order. Verify the request is accepted only in sandbox mode, the response includes a sandbox order record, and the service never communicates with Binance mainnet.

**Acceptance Scenarios**:

1. **Given** an authenticated user has sufficient virtual funds, **When** the user submits a Market order with valid symbol, side, and quantity, **Then** the API creates a sandbox order and returns status, executed quantity, cumulative quote quantity, and virtual balance impact.
2. **Given** an authenticated user submits a Limit order, **When** the payload includes valid price, quantity, time-in-force, and client order ID, **Then** the API creates a sandbox order with the provided terms and returns the sandbox order details.
3. **Given** a user submits an order with insufficient virtual funds, **When** the order is evaluated, **Then** the API rejects it with a structured insufficient-funds response and no live endpoint is attempted.
4. **Given** `LIVE_TRADING_ENABLED=false`, **When** any order request is made, **Then** the request is still allowed only as a sandbox or virtual order and cannot become a live order.
5. **Given** `LIVE_TRADING_ENABLED=true` is accidentally set, **When** this unified sandbox service handles an order request, **Then** it still refuses any mainnet or live trading path because the feature is Testnet-only by design.
6. **Given** an order request includes withdrawal, margin, futures, leverage, or mainnet flags, **When** the request is validated, **Then** the API rejects it as out of scope.

---

### User Story 4 - Migrate Legacy Provider Integrations Safely (Priority: P2)

A maintainer removes direct legacy Binance and VN Direct API behavior from the active backend surface and routes supported Binance behavior through the unified sandbox service. VN Direct compatibility is handled explicitly without external VN Direct traffic because the feature has a strict Binance Testnet-only boundary.

**Why this priority**: The system currently has legacy exchange-specific connectors and docs. The migration must be explicit so future work does not accidentally preserve a second network path or reintroduce mainnet trading risk.

**Independent Test**: Run scope tests that inspect supported legacy paths and outbound clients. Verify Binance-compatible read paths delegate to the unified sandbox service, VN Direct paths return documented migration responses, and no active code path calls non-Testnet exchange domains.

**Acceptance Scenarios**:

1. **Given** a legacy Binance market-data request maps to candle data, **When** the request is handled, **Then** it is served through the unified sandbox service using the same validation and response normalization as `GET /candles`.
2. **Given** a legacy VN Direct request is made, **When** the backend handles it, **Then** the response explains that VN Direct external access is retired for this sandbox feature and no VN Direct network call occurs.
3. **Given** a maintainer reviews OpenAPI, **When** they inspect the new endpoints, **Then** the canonical sandbox endpoints are clearly documented and legacy migration behavior is not ambiguous.
4. **Given** tests run without network access, **When** provider clients are mocked, **Then** unit tests can prove no mainnet or VN Direct fallback exists.

---

### User Story 5 - Test the Sandbox API with Bruno (Priority: P2)

A developer imports the repo-local Bruno collection, selects the local environment, and runs candle, balance, and order requests against a local backend using placeholders for safe values. The collection documents the sandbox behavior through request names, variables, and example payloads.

**Why this priority**: The Bruno collection is the minimal runnable example for the feature. It lets developers verify the API contract without hand-writing requests.

**Independent Test**: Open the Bruno collection, select the local environment, set `jwt`, and run the included requests in order. Verify all requests use local backend variables and the canonical endpoint paths.

**Acceptance Scenarios**:

1. **Given** the Bruno client is installed, **When** a developer opens the TradingClaw collection, **Then** the collection contains a Binance Sandbox folder with requests for candles, balances, Market order, and Limit order.
2. **Given** the local Bruno environment is selected, **When** requests run, **Then** they use variables for `base_url`, `api_prefix`, `jwt`, `symbol`, `interval`, `limit`, `order_side`, `order_quantity`, `order_price`, and `client_order_id`.
3. **Given** a developer has not set a JWT, **When** they run authenticated balance or order requests, **Then** the collection surfaces the backend 401 response without embedding real credentials.
4. **Given** a developer reviews the collection files, **When** they inspect request bodies and environment files, **Then** no real API keys, secret keys, JWTs, or exchange credentials are present.

---

### Edge Cases

- What happens when a configured Binance URL points to `api.binance.com`, `stream.binance.com`, or any non-Testnet host? The service rejects startup or request handling with a configuration error before any outbound call.
- What happens when Binance Testnet returns rate limiting or a temporary outage? The API returns a structured provider error and does not fall back to mainnet, VN Direct, cached live data, or another provider.
- What happens when a candle request asks for too many records? The API rejects the request or clamps only if the clamp is documented in the response and OpenAPI examples.
- What happens when candle time bounds are reversed? The API returns a validation error identifying the invalid date range.
- What happens when order quantity or price is zero or negative? The order is rejected with a validation error.
- What happens when a Limit order omits price? The request is rejected with a validation error.
- What happens when a Market order includes a limit-only field? The API ignores only documented harmless fields or rejects the request consistently through the request model.
- What happens when a client repeats the same order with the same client order ID? The API returns an idempotent response or a duplicate-order error without submitting a second sandbox order.
- What happens when Binance Testnet accepts an order but balance refresh fails? The order response still returns the sandbox order status and marks balance impact as pending or unavailable.
- What happens when legacy VN Direct symbols such as `VNM` are sent to the new candle endpoint? The API rejects them as unsupported sandbox symbols rather than trying VN Direct.

## Requirements

### Functional Requirements

#### Sandbox Boundary and Migration

- **FR-001**: System MUST expose a single canonical Binance sandbox integration surface for candles, balances, and virtual orders, named and documented as the unified `python-binance` sandbox service.
- **FR-002**: System MUST use `https://testnet.binance.vision` as the only allowed external exchange HTTP base URL for this feature.
- **FR-003**: System MUST NOT communicate with Binance mainnet, Binance production WebSocket hosts, VN Direct, or any other exchange provider while serving this feature.
- **FR-004**: System MUST keep `LIVE_TRADING_ENABLED=false` as the default environment state.
- **FR-005**: System MUST NOT treat `LIVE_TRADING_ENABLED=true` as permission for this feature to perform live trading; this feature remains Binance Testnet-only in every environment.
- **FR-006**: System MUST reject or fail closed when configuration attempts to route the unified sandbox service to any host other than `https://testnet.binance.vision`.
- **FR-007**: System MUST migrate supported legacy Binance candle/OHLCV behavior to the unified sandbox service without preserving a direct Binance mainnet code path.
- **FR-008**: System MUST retire active VN Direct external calls for this feature by returning a documented migration or unsupported-provider response for legacy VN Direct paths.
- **FR-009**: System MUST ensure no raw API key, secret key, JWT, or exchange credential appears in endpoint responses, OpenAPI examples, logs intended for users, or Bruno collection files.

#### Candles

- **FR-010**: System MUST expose `GET /api/v1/candles` as the canonical endpoint for historical candle data.
- **FR-011**: `GET /api/v1/candles` MUST accept query parameters for `symbol`, `interval`, optional `start_time`, optional `end_time`, and optional `limit`.
- **FR-012**: System MUST validate `symbol` as a supported Binance Testnet symbol and reject unsupported market or VN Direct symbols.
- **FR-013**: System MUST validate `interval` against the supported Binance kline intervals documented in OpenAPI.
- **FR-014**: System MUST enforce a documented maximum candle limit compatible with Binance Testnet constraints.
- **FR-015**: System MUST return normalized candle objects containing `symbol`, `interval`, `open_time`, `close_time`, `open`, `high`, `low`, `close`, `volume`, `trade_count`, and `source`.
- **FR-016**: System MUST return candle arrays in chronological order.
- **FR-017**: System MUST include request metadata in the candle response, including requested symbol, interval, limit, source, and retrieval timestamp.

#### Balances

- **FR-018**: System MUST expose `GET /api/v1/balances` as the canonical endpoint for virtual sandbox balances.
- **FR-019**: `GET /api/v1/balances` MUST require authenticated user context.
- **FR-020**: System MUST return only balances associated with the authenticated user's configured Binance Testnet account or virtual sandbox account.
- **FR-021**: Each balance item MUST include `asset`, `free`, `locked`, `total`, `source`, and `updated_at`.
- **FR-022**: System MUST identify balance data as sandbox or virtual funds in the response.
- **FR-023**: System MUST return a setup-required error when the user has no usable sandbox account configuration.
- **FR-024**: System MUST never fall back to live Binance balances, VN Direct balances, or persisted legacy balances.

#### Orders

- **FR-025**: System MUST expose `POST /api/v1/orders` as the canonical endpoint for virtual sandbox order placement.
- **FR-026**: `POST /api/v1/orders` MUST require authenticated user context.
- **FR-027**: System MUST support only Spot `MARKET` and `LIMIT` order types for this feature.
- **FR-028**: Order requests MUST include `symbol`, `side`, `type`, quantity information, and a client-provided or server-generated idempotency key.
- **FR-029**: Limit order requests MUST include a positive `price` and a supported `time_in_force`.
- **FR-030**: Market order requests MUST include a positive base quantity or quote quantity according to the documented request model.
- **FR-031**: System MUST reject withdrawal, margin, futures, leverage, stop, OCO, trailing stop, and live-mode order fields for this feature.
- **FR-032**: System MUST check available virtual funds before accepting an order when balance data is available.
- **FR-033**: System MUST return structured insufficient-funds errors without attempting live execution.
- **FR-034**: Successful order responses MUST include `order_id`, `client_order_id`, `symbol`, `side`, `type`, `status`, `price`, `orig_qty`, `executed_qty`, `cumulative_quote_qty`, `fills`, `virtual_balance_impact`, `source`, and `created_at`.
- **FR-035**: System MUST label every order response as sandbox, testnet, or virtual, never as live.
- **FR-036**: System MUST make repeated submissions with the same idempotency key safe from duplicate order creation.

#### FastAPI and OpenAPI Contract

- **FR-037**: The FastAPI application MUST document `GET /candles`, `GET /balances`, and `POST /orders` in OpenAPI under the existing API prefix.
- **FR-038**: OpenAPI documentation MUST include request models, response models, validation errors, provider errors, authentication requirements, and example payloads for each endpoint.
- **FR-039**: OpenAPI summaries and descriptions MUST state that the service is Binance Testnet-only and cannot trade live funds.
- **FR-040**: Response models MUST use stable field names and documented types so Bruno, frontend, and tests can rely on them.
- **FR-041**: Endpoint errors MUST use structured response bodies with `code`, `message`, and optional `details`.
- **FR-042**: The API MUST preserve existing health and authentication behavior while adding the new sandbox endpoints.

#### Bruno Collection

- **FR-043**: System MUST include a repo-local Bruno collection for the unified Binance sandbox API.
- **FR-044**: The Bruno collection MUST include a local environment with `base_url`, `api_prefix`, `jwt`, `symbol`, `interval`, `limit`, `order_side`, `order_quantity`, `order_price`, and `client_order_id`.
- **FR-045**: The Bruno collection MUST include requests for candle retrieval, balance retrieval, Market order placement, Limit order placement, and at least one invalid/safety case.
- **FR-046**: Bruno request bodies and environments MUST use placeholders and safe defaults only.
- **FR-047**: Bruno documentation or request names MUST make it clear that the requests target local backend endpoints and Binance Testnet behavior.

#### Documentation, Tests, and Demo

- **FR-048**: Backend documentation MUST be updated under `docs/backend` to describe the unified sandbox service, endpoint contracts, safety constraints, and legacy migration behavior.
- **FR-049**: The feature MUST include unit tests for sandbox URL enforcement, candle normalization, balance response behavior, Market order validation, Limit order validation, idempotency, and legacy provider migration.
- **FR-050**: The feature MUST include route or contract tests proving OpenAPI contains the three canonical endpoints and their documented models.
- **FR-051**: The feature MUST include a demo or minimal runnable example showing candles, balances, Market order, and Limit order using only sandbox or virtual funds.

### Endpoint Contract Summary

#### `GET /api/v1/candles`

| Contract Item | Required Fields |
| --- | --- |
| Query request | `symbol`, `interval`, optional `start_time`, optional `end_time`, optional `limit` |
| Successful response | `symbol`, `interval`, `source`, `retrieved_at`, `limit`, `candles` |
| Candle item | `open_time`, `close_time`, `open`, `high`, `low`, `close`, `volume`, `trade_count`, `source` |
| Error responses | validation error, unsupported symbol, unsupported interval, provider unavailable, sandbox configuration error |
| OpenAPI notes | Must describe Binance Testnet-only source and supported intervals |

#### `GET /api/v1/balances`

| Contract Item | Required Fields |
| --- | --- |
| Request context | Authenticated user derived from JWT |
| Successful response | `source`, `account_mode`, `updated_at`, `balances` |
| Balance item | `asset`, `free`, `locked`, `total`, `source`, `updated_at` |
| Error responses | unauthorized, sandbox account not configured, provider unavailable, sandbox configuration error |
| OpenAPI notes | Must state balances are virtual sandbox funds and never live funds |

#### `POST /api/v1/orders`

| Contract Item | Required Fields |
| --- | --- |
| Request context | Authenticated user derived from JWT |
| Common request body | `symbol`, `side`, `type`, `client_order_id` or equivalent idempotency key |
| Market order body | `symbol`, `side`, `type=MARKET`, positive base quantity or quote quantity, idempotency key |
| Limit order body | `symbol`, `side`, `type=LIMIT`, positive quantity, positive `price`, `time_in_force`, idempotency key |
| Successful response | `order_id`, `client_order_id`, `symbol`, `side`, `type`, `status`, `price`, `orig_qty`, `executed_qty`, `cumulative_quote_qty`, `fills`, `virtual_balance_impact`, `source`, `created_at` |
| Error responses | unauthorized, validation error, insufficient virtual funds, duplicate idempotency key, unsupported order type, provider unavailable, sandbox configuration error |
| OpenAPI notes | Must state Market and Limit are the only supported order types and all results are sandbox or virtual |

#### Shared Error Body

| Field | Meaning |
| --- | --- |
| `code` | Stable machine-readable error code |
| `message` | Human-readable explanation |
| `details` | Optional structured context such as invalid field, allowed intervals, or provider status |

### Key Entities

- **Sandbox Service**: The single exchange integration boundary for this feature. It accepts backend requests for candles, balances, and virtual orders and is permitted to call only Binance Testnet.
- **Candle Request**: Query input for symbol, interval, optional start time, optional end time, and limit.
- **Candle**: A normalized historical price bar with open and close time, OHLC values, volume, trade count, and source.
- **Balance Snapshot**: A user-scoped view of virtual sandbox funds, with asset, free amount, locked amount, total amount, source, and update timestamp.
- **Order Request**: A user-scoped Market or Limit order request with symbol, side, type, quantity, optional price, time-in-force for Limit orders, and idempotency key.
- **Sandbox Order**: The result of a virtual or Binance Testnet order, including status, quantities, fills, source, timestamps, and virtual balance impact.
- **Legacy Migration Response**: A structured response for retired or compatibility provider paths, especially VN Direct paths that cannot operate under the Binance Testnet-only constraint.
- **Bruno Local Environment**: A collection environment containing safe local variables for manual endpoint verification.

## Success Criteria

### Measurable Outcomes

- **SC-001**: A developer can retrieve 20 `BTCUSDT` candles from `GET /api/v1/candles` in under 2 seconds in a normal local development environment when Binance Testnet is available.
- **SC-002**: 100% of feature tests that inspect outbound exchange destinations confirm the only allowed external exchange host is `https://testnet.binance.vision`.
- **SC-003**: A user can view sandbox balances through `GET /api/v1/balances` without any raw secret material appearing in the response.
- **SC-004**: A user can submit one Market order and one Limit order through `POST /api/v1/orders`, using virtual funds only, and receive stable sandbox order responses.
- **SC-005**: Repeating an order request with the same idempotency key does not create duplicate sandbox orders in tests.
- **SC-006**: The generated OpenAPI schema includes the three canonical endpoints, request and response models, authentication requirements for balances and orders, and sandbox-only descriptions.
- **SC-007**: The Bruno collection can be opened locally and all included requests resolve variables from the local environment without embedded real credentials.
- **SC-008**: Legacy VN Direct paths have zero successful external network calls in test coverage and return documented migration or unsupported-provider responses.
- **SC-009**: Backend documentation, unit tests, and a demo or minimal runnable example are updated before implementation is considered complete.
- **SC-010**: Existing Phase 1 through Phase 3A regression tests continue to pass after the migration.

---

## Out of Scope

| Excluded Item | Reason |
| --- | --- |
| Binance mainnet trading | Violates the Testnet-only requirement |
| Any live trading unlock through `LIVE_TRADING_ENABLED` | This feature remains sandbox-only even if the flag is changed |
| VN Direct external API access | The feature is restricted to Binance Testnet only |
| Withdrawal flows | Not supported and not safe for this feature |
| Margin, futures, leverage, stop, OCO, and trailing-stop orders | Initial order scope is Market and Limit only |
| Persisted portfolio accounting beyond what is needed for a sandbox response | The feature focuses on current virtual balances and order responses |
| Frontend candle chart implementation | The backend returns candle data suitable for viewing, but no frontend work is required by this spec |
| Real API secrets in Bruno environments | Collection must use placeholders only |

---

## Risks and Mitigations

| Risk | Impact | Mitigation |
| --- | --- | --- |
| A legacy mainnet Binance URL remains reachable | Could violate the sandbox boundary | Add configuration validation and outbound-host tests that fail closed |
| VN Direct compatibility is misunderstood as active VN Direct support | Maintainers may expect stock-market data to work | Return explicit migration responses and document that VN Direct external calls are retired for this feature |
| Testnet order behavior is mistaken for live order behavior | Users may misinterpret results | Label all balances and orders as sandbox, testnet, or virtual in responses and docs |
| Missing idempotency causes duplicate sandbox orders | Manual testing can create confusing duplicate state | Require idempotency keys for order requests |
| Bruno collection accidentally contains real credentials | Secret leakage | Use placeholders only and add review/test checks for credential-like values |
| Binance Testnet outage blocks demos | Demo friction | Return structured provider errors and document expected setup and availability assumptions |

---

## Assumptions

- The canonical endpoint paths are registered under the existing backend API prefix, so user-facing paths are `GET /api/v1/candles`, `GET /api/v1/balances`, and `POST /api/v1/orders`.
- `GET /candles` is read-only and may remain public unless project auth policy requires all sandbox endpoints to require JWT.
- `GET /balances` and `POST /orders` require the authenticated user context because they are user-scoped account and order operations.
- Binance Testnet virtual funds are the intended account balance source. If local offline simulation is used for tests, responses must clearly identify the source and must not pretend to be live exchange data.
- Legacy VN Direct functionality cannot be preserved as external VN Direct calls under the strict Binance Testnet-only rule. The migration behavior is therefore an explicit unsupported or retired-provider response.
- Existing encrypted credential storage may be reused for sandbox credentials, but raw credentials must never be returned or stored in Bruno files.
- No database migration is assumed unless planning determines persisted sandbox order history is required; the initial spec is satisfied by endpoint behavior, docs, tests, and demo coverage.
