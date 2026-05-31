# Research: Unified Binance Sandbox Integration & Legacy API Migration

## R1: `python-binance` Wrapper Boundary

**Decision**: Use a dedicated wrapper module, `src/apps/external/binance_sandbox_client.py`, as the only `python-binance` integration point.

**Rationale**: The existing code keeps provider-specific behavior under `src/apps/external`. A wrapper lets the rest of the backend depend on local models and exceptions, not on third-party client return shapes. It also centralizes the Testnet URL guard.

**Alternatives considered**:

- Call `python-binance` directly from FastAPI routes. Rejected because routes would mix HTTP, auth, and provider logic.
- Modify the existing `BinanceClient`. Rejected because it currently represents public market data and uses `httpx`; the sandbox feature needs signed account and order calls.

**References**:

- https://pypi.org/project/python-binance/
- https://python-binance.readthedocs.io/en/latest/overview.html

## R2: Binance Testnet URL Enforcement

**Decision**: Add `BINANCE_TESTNET_BASE_URL=https://testnet.binance.vision` and validate that exact host before creating or using the sandbox client.

**Rationale**: The feature requires strict sandbox control. A fail-closed config check is more reliable than relying only on developer discipline or route naming.

**Alternatives considered**:

- Reuse `BINANCE_BASE_URL`. Rejected because it currently defaults to mainnet.
- Trust `python-binance` `testnet=True` without inspecting resolved target. Rejected because the spec requires the explicit Testnet URL and no live fallback.

**Reference**:

- https://developers.binance.com/docs/binance-spot-api-docs/testnet/rest-api

## R3: Credential Namespace

**Decision**: Add a `binance_testnet` exchange credential namespace through a `src/db` migration and route validation update.

**Rationale**: Testnet and mainnet credentials are different. Reusing the existing `binance` namespace would make it easy to store or select the wrong credential.

**Alternatives considered**:

- Reuse `binance` credentials. Rejected due to mainnet/testnet ambiguity.
- Put sandbox credentials in `.env`. Rejected because the feature is user-scoped and raw secrets should not live in docs or collection files.

## R4: Candle Interval Standardization

**Decision**: Accept Binance Spot kline intervals and document them in OpenAPI: `1s`, `1m`, `3m`, `5m`, `15m`, `30m`, `1h`, `2h`, `4h`, `6h`, `8h`, `12h`, `1d`, `3d`, `1w`, `1M`.

**Rationale**: Matching Binance intervals avoids translation errors and makes legacy Binance OHLCV migration direct.

**Alternatives considered**:

- Support only `1m`, `5m`, `1h`, `1d`. Rejected for backend planning because this is a UI simplification, not a backend limitation.
- Accept arbitrary strings and let Binance reject them. Rejected because validation should be visible in OpenAPI and unit tests.

## R5: Order Idempotency

**Decision**: Require `client_order_id` or generate one server-side and pass it as the Binance Testnet client order ID. Treat duplicate IDs as safe duplicate submissions.

**Rationale**: The spec requires duplicate-safe order submission but does not require local order persistence. Binance client order IDs provide a provider-backed idempotency surface.

**Alternatives considered**:

- Persist order requests in a new local table. Rejected for this feature because order history is not required.
- Ignore idempotency. Rejected by the spec.

## R6: Legacy VN Direct Migration

**Decision**: Keep legacy route files but return a structured retired-provider response for VN Direct paths. Do not call `VNDirectClient` in migrated request handling.

**Rationale**: The spec requires no non-Testnet provider communication while preserving clear migration behavior.

**Alternatives considered**:

- Delete VN Direct files immediately. Rejected because unrelated legacy tests and docs may still reference them.
- Keep VN Direct active. Rejected by the strict Binance Testnet-only requirement.
