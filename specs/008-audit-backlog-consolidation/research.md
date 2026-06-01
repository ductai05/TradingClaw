# Research: Audit Backlog Consolidation

## Decision: Use Current Repository Evidence As The Verification Source

**Rationale**: Spec 004 tasks were written before later specs reorganized tests, retired VNDirect, added Binance sandbox behavior, and expanded bot execution. The audit must verify current files and behavior, not restore older planned shapes.

**Alternatives considered**:

- Mark tasks by original target path only. Rejected because several tests moved into `src/apps/tests/api`, `src/apps/tests/services`, and `src/apps/tests/external`.
- Require exact original behavior for VNDirect tasks. Rejected because Spec 007 intentionally retired active VNDirect connector behavior.
- Infer completion from later specs without checking files. Rejected because the audit requires file-level evidence.

## Decision: Treat VNDirect Client Tasks As Superseded

**Rationale**: `src/apps/external/vndirect_client.py` and the original `src/apps/tests/test_vndirect_client.py` are absent. Current active code contains only negative VNDirect rejection tests in `src/apps/tests/api/test_market_data_routes.py` and `src/apps/tests/services/test_credentials.py`. This matches the feature requirement to mark T007 and T009 checked with a supersession note.

**Alternatives considered**:

- Leave T007 and T009 unchecked. Rejected because the user explicitly allowed supersession by Spec 007 retirement.
- Recreate VNDirect tests or connector code. Rejected because this feature is audit-only and Spec 007 retired active VNDirect support.

## Decision: Recognize Relocated Tests As Valid Evidence

**Rationale**: Spec 004 expected tests at root-level paths such as `src/apps/tests/test_market_data_routes.py`. Current repository organization groups tests by concern:

- `src/apps/tests/external/test_binance_client.py`
- `src/apps/tests/external/test_binance_ws.py`
- `src/apps/tests/services/test_market_data_service.py`
- `src/apps/tests/api/test_market_data_routes.py`
- `src/apps/tests/services/test_websocket_manager.py`

These relocated files should be accepted as evidence when they cover the expected behavior.

**Alternatives considered**:

- Require exact original paths. Rejected because it would create false unresolved tasks.
- Move tests back to original root-level paths. Rejected because that would be a codebase organization change outside the audit scope.

## Decision: Catalog Active Backend Docs Only

**Rationale**: AGENTS.md and the constitution identify `docs/backend/` as the source of truth and `docs/backend-legacy/` as historical reference only. Future-item scanning must therefore use active backend docs only.

**Alternatives considered**:

- Scan all docs. Rejected because legacy docs would inflate the backlog with superseded historical items.
- Scan only the known files named in the prompt. Rejected because `rg` found additional future/planned items in active backend docs that must be cataloged or explicitly dismissed.

## Current State Inventory For Spec 004 Paths

| Spec 004 target | Current state | Audit implication |
| --- | --- | --- |
| `.env.example` | Exists and includes Binance/Testnet/WebSocket env vars plus `LIVE_TRADING_ENABLED=false`. | Verify T023 and T034 evidence. |
| `requirements.txt` | Exists. | Verify T024 by inspecting comment and install behavior if needed. |
| `src/apps/core/config.py` | Exists and includes `BINANCE_BASE_URL`, `BINANCE_TESTNET_BASE_URL`, `BINANCE_WS_URL`, WebSocket timing settings, and `LIVE_TRADING_ENABLED: bool = False`. `VNDIRECT_BASE_URL` is absent after retirement. | T001 should account for VNDirect supersession while verifying remaining settings. |
| `src/apps/schemas/market_data.py` | Exists with `Asset`, `Ticker`, and `OHLCV`. | Verify T002. |
| `src/apps/external/__init__.py` | Exists. | Verify T003 package init. |
| `src/apps/external/errors.py` | Exists with `ProviderNotFound`, `SymbolNotFound`, `NotSupported`, and `ProviderUnavailable`. | Verify T003. |
| `src/apps/external/interface.py` | Exists with `IExchangeClient`. | Verify T004. |
| `src/apps/external/registry.py` | Exists with `ConnectorRegistry`, `register`, `get`, and `providers`. | Verify T005. |
| `src/apps/external/binance_client.py` | Exists with `BinanceClient`, ticker, assets, OHLCV, retry, and error handling behavior. | Verify T008 and relocated T006 tests. |
| `src/apps/external/vndirect_client.py` | Absent. | Mark T009 superseded by Spec 007 retirement if active rejection evidence holds. |
| `src/apps/external/binance_ws.py` | Exists with `binance_ws_stream` and normalization behavior. | Verify T017 with relocated tests. |
| `src/apps/tests/conftest.py` | Exists with fake repositories and `FakeExchangeClient` fixtures. | Verify T010. |
| `src/apps/tests/test_binance_client.py` | Absent. | Use relocated `src/apps/tests/external/test_binance_client.py` for T006. |
| `src/apps/tests/test_vndirect_client.py` | Absent. | Mark T007 superseded by Spec 007 retirement. |
| `src/apps/tests/test_market_data_service.py` | Absent. | Use relocated `src/apps/tests/services/test_market_data_service.py` for T011, T021, and T022. |
| `src/apps/tests/test_market_data_routes.py` | Absent. | Use relocated `src/apps/tests/api/test_market_data_routes.py` for T012. |
| `src/apps/tests/test_websocket_manager.py` | Absent. | Use relocated `src/apps/tests/services/test_websocket_manager.py` for T016. |
| `src/apps/services/market_data_service.py` | Exists. Current behavior routes legacy Binance OHLCV through sandbox service and rejects some legacy Binance operations as unsupported. | Verify T013 with current behavior notes. |
| `src/apps/api/routes/market_data.py` | Exists with market data router, 3 route handlers, and retired-provider rejection. | Verify T014 with current rejection behavior. |
| `src/apps/main.py` | Exists and includes `market_data_router`, `ws_market_router`, `WebSocketManager`, `MarketDataService`, and lifecycle wiring. Registry is not populated with a VNDirect connector. | Verify T015 and T020 with current post-retirement behavior. |
| `src/apps/services/websocket_manager.py` | Exists with subscriptions, upstream tasks, polling fallback, ping loop, backend listeners, and broadcast. | Verify T018. |
| `src/apps/api/routes/ws_market.py` | Exists with `@router.websocket("/ws/market/{symbol}")`. | Verify T019. |
| `docs/backend/api/endpoints.md` | Exists and lists market data and WebSocket endpoints as Phase 2. | Verify T025. |
| `docs/backend/services/connectors.md` | Exists and documents active connector boundaries plus retired equity connector status. | Verify T026. |
| `docs/backend/api/websocket.md` | Exists and documents WebSocket streaming and backend listener behavior. | Verify T027. |
| `docs/backend/deployment/environment-variables.md` | Exists and documents WebSocket env vars. | Verify T028. |
| `docs/backend/testing/testing-strategy.md` | Exists and lists Phase 2 tests plus future planned tests. | Verify T029 and catalog future tests. |
| `docs/backend/testing/demo-guide.md` | Exists with Demo 4, Demo 5, Binance sandbox demo, and Future Demos 10 through 14. | Verify T030 and catalog future demos. |
| `docs/backend/getting-started.md` | Exists with WebSocket testing instructions using `wscat`. | Verify T035. |

## Current Future-Item Scan Findings

The active `docs/backend/` scan found future or planned items in these areas:

- Eight future test files in `docs/backend/testing/testing-strategy.md`.
- Future LLM testing notes in `docs/backend/testing/testing-strategy.md`.
- Demo 10 through Demo 14 in `docs/backend/testing/demo-guide.md`.
- Order execution future scope and guard chain in `docs/backend/services/order-execution.md`.
- ML model and model ensemble future scope in `docs/backend/architecture/ml-models.md`.
- Insight Agent future signal flow in `docs/backend/services/agents/insight-agent.md`.
- Future or planned database tables in `docs/backend/architecture/database-design.md`.
- Future DTO groups in `docs/backend/api/data-contracts.md`.
- Future agent orchestration in `docs/backend/services/agents/overview.md`.
- Future Monitor and Tutor Agent capabilities in their service docs.
- Future endpoint rows in `docs/backend/api/endpoints.md`.
- Future provider key context in `docs/backend/deployment/environment-variables.md`.

## Decision: One Consolidated Backlog Document At `specs/backlog-audit.md`

**Rationale**: The backlog is a cross-spec audit artifact requested at `specs/backlog-audit.md`. Active backend documentation under `docs/backend/` remains the source material, while the consolidated backlog lives beside the specs it summarizes.

**Alternatives considered**:

- Store the backlog only under `specs/008-audit-backlog-consolidation/`. Rejected because the requested artifact should be a stable top-level specs audit file, not hidden inside one feature directory.
- Store the backlog under active backend docs. Rejected because the user requested `specs/backlog-audit.md` for the consolidated backlog artifact.
- Split future catalog and next specs into multiple docs. Rejected because the request asks for a consolidated backlog.

## Decision: Use Static Verification As The Primary Test Mechanism

**Rationale**: This feature changes task checkboxes and documentation artifacts only. Static verification commands prove file scope, references, future-item coverage, no forbidden source mutations, and no secret-bearing evidence. Existing pytest commands can be run optionally when a task outcome depends on behavior rather than file existence.

**Alternatives considered**:

- Add unit tests for the audit. Rejected because there is no runtime code under test.
- Run the full backend suite as a mandatory gate. Rejected for planning because the implementation is docs-only, though existing tests may be run as supporting evidence.
