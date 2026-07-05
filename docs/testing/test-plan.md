# TradingClaw Test Plan

> **Scope**: Project-wide testing strategy covering backend (Python/FastAPI), frontend (React/Vite), and manual API testing (Bruno).
> For backend-specific test details, see [`docs/backend/testing/testing-strategy.md`](../backend/testing/testing-strategy.md).
> For frontend-specific test details, see [`frontend-testing.md`](frontend-testing.md).
> For Bruno collection usage, see [`bruno-testing.md`](bruno-testing.md).

## 1. Purpose and Scope

This document is the master test plan for TradingClaw. It defines:

- What is tested and what is excluded
- Test levels, environments, tools, and coverage targets
- NFR-to-test traceability
- Commands for executing all test suites
- Reporting and CI integration

### In Scope

- Backend API routes, services, repositories, external connectors, and security controls under `src/apps/`
- Frontend React components, hooks, stores, API clients, and feature pages under `src/web/src/`
- Manual API validation through the Bruno collection under `bruno/TradingClaw API/`
- Database migration integrity under `src/db/`
- Secret hygiene across source code, docs, demos, and Bruno files

### Out of Scope

- Load/performance testing (k6, Locust) as defined in NFR-P-01 through NFR-P-06; planned for future phases
- OWASP ZAP automated security scanning; planned for future phases
- End-to-end browser testing (Playwright/Cypress); not yet configured
- Live exchange integration testing; sandbox/Testnet only

## 2. Test Levels

### 2.1 Unit Tests

Isolated tests for individual functions, classes, and components.

| Surface | Framework | Location | Isolation Method |
| --- | --- | --- | --- |
| Backend | pytest + pytest-asyncio | `src/apps/tests/` | Fake repositories, fake exchange clients, in-memory stores |
| Frontend | Vitest + @testing-library/react | `src/web/src/**/*.test.{ts,tsx}` | Axios adapter mocks, MSW handlers, FakeWebSocket, seeded auth sessions |

### 2.2 Integration Tests

Tests that verify interactions between multiple components.

| Surface | Scope | Location |
| --- | --- | --- |
| Backend API (ASGI) | FastAPI routes with service + dependency overrides | `src/apps/tests/api/` |
| Backend real API | Live Binance Testnet connectivity (conditional) | `src/apps/tests/integration/test_real_api.py` |
| Frontend workflow | Protected routes with auth state transitions | `src/web/src/components/shared/protected-workflow-state.integration.test.tsx` |

### 2.3 Contract Tests

Tests that verify API response schemas match documented contracts.

| Scope | Test File |
| --- | --- |
| Binance Sandbox OpenAPI schema | `src/apps/tests/api/test_binance_sandbox_openapi.py` |
| Phase 3A OpenAPI endpoints/tags/responses | `src/apps/tests/api/test_bot_routes.py` (OpenAPI assertions) |
| Frontend TypeScript compilation | `tsc -b` (CI build step) |

### 2.4 Security Tests

| Scope | Test File |
| --- | --- |
| Secret hygiene (no raw keys in code/docs/Bruno) | `src/apps/tests/security/test_secret_hygiene.py` |
| Credential encryption correctness | `src/apps/tests/core/test_encryption.py` |
| JWT auth validation (expired, missing, invalid) | `src/apps/tests/api/test_auth_routes.py` |
| Cross-user data isolation | `src/apps/tests/api/test_tutor_routes.py` (cross-user 404) |
| Frontend token redaction | `src/web/src/lib/redaction.test.ts` |

### 2.5 Manual / Demo Tests

Hands-on verification through API clients and the browser.

| Tool | Scope | Guide |
| --- | --- | --- |
| Bruno collection | 9 API request folders covering Demos 0-9 and Binance Sandbox | [`bruno-testing.md`](bruno-testing.md) |
| curl / Swagger UI | Backend demo procedures | [`demo-guide.md`](../backend/testing/demo-guide.md) |
| Browser | Frontend pages and user flows | Manual verification |

## 3. Test Environments

### 3.1 Local Development

- Backend: `uvicorn src.apps.main:app --reload --port 8000`
- Frontend: `cd src/web && npm run dev` (port 5173)
- Database: Supabase CLI (`supabase start`) or cloud project
- All tests run fully offline with fake repositories and mock clients

### 3.2 CI Pipeline

Two GitHub Actions workflows are configured:

| Workflow | File | Trigger | Steps |
| --- | --- | --- | --- |
| Backend CI | `.github/workflows/backend.yml` | Push to `main`, PRs touching `src/apps/`, `src/db/`, `requirements.txt` | ruff lint, pytest |
| Frontend CI | `.github/workflows/frontend.yml` | Push to `main`, PRs touching `src/web/` | eslint, vitest, `tsc -b && vite build` |

CI tests require no secrets. Backend tests use fake repositories and clients. Frontend tests use committed `.env.test` with mock values.

### 3.3 Binance Spot Testnet Sandbox

For Testnet integration testing (not CI):

```env
LIVE_TRADING_ENABLED=false
BINANCE_USE_TESTNET=true
BINANCE_TESTNET_BASE_URL=https://testnet.binance.vision
```

The conditional integration test at `src/apps/tests/integration/test_real_api.py` hits the real Testnet. It is skipped by default in CI and local runs.

## 4. Tools and Frameworks

### Backend

| Tool | Version | Purpose |
| --- | --- | --- |
| pytest | via `requirements.txt` | Test runner |
| pytest-asyncio | via `requirements.txt` | Async test support |
| pytest-cov | via `requirements.txt` | Coverage measurement |
| httpx (ASGI transport) | via `requirements.txt` | In-process API testing |
| ruff | via `requirements.txt` | Linting |

### Frontend

| Tool | Version | Purpose |
| --- | --- | --- |
| Vitest | ^4.1.4 | Test runner (jsdom environment) |
| @testing-library/react | ^16.3.2 | Component rendering and queries |
| @testing-library/user-event | ^14.6.1 | User interaction simulation |
| @testing-library/jest-dom | ^6.9.1 | DOM assertion matchers |
| MSW | ^2.13.3 | API mocking (service workers) |
| TypeScript | ~6.0.2 | Type checking (`tsc --noEmit`) |
| eslint | ^9.39.4 | Linting |

### Manual Testing

| Tool | Purpose |
| --- | --- |
| Bruno | API collection with environment variables and secret management |
| wscat | WebSocket manual testing |
| Swagger UI | Interactive API exploration at `/docs` |

## 5. Coverage Requirements

### 5.1 Backend (NFR-M-01)

- **Target**: >= 80% line coverage on `src/apps/services/` and `src/apps/api/routes/`
- **Current**: 92% overall (`src/apps/`)
- **Enforced**: via `pytest-cov` (CI enforcement planned)
- **Excluded**: test files, config files, migration files

Command:

```bash
python -m pytest src/apps/tests/ -v --cov=src/apps --cov-report=term-missing
```

### 5.2 Frontend

- **Target**: No hard gate yet; coverage reporting is available
- **Enforcement**: TypeScript compilation (`tsc -b`) and lint (`eslint`) are CI gates
- **Current**: 103 test files covering all major features, components, stores, and API layers

Command:

```bash
cd src/web && npm run test
```

## 6. NFR Traceability Matrix

This matrix maps each P0 NFR to the test files and commands that verify compliance.

| NFR ID | Requirement | Test Files / Commands | Status |
| --- | --- | --- | --- |
| NFR-P-01 | Market chart latency p50 <= 500ms | Future: Lighthouse + synthetic prober | Planned |
| NFR-P-02 | RiskGuard alert p95 <= 2s | Future: Locust scenario | Planned |
| NFR-P-03 | REST API p95 <= 300ms (warm cache) | Future: k6 load test | Planned |
| NFR-P-05 | LLM call p95 <= 2s | Future: prober + OTel span | Planned (no LLM in Phase 3A) |
| NFR-S-01 | 500 concurrent users | Future: load test | Planned |
| NFR-S-05 | LLM cost <= $200/month | Future: cost report from api_usage_logs | Planned (no LLM in Phase 3A) |
| NFR-A-01 | Backend uptime >= 99% | `api/test_health_routes.py` | Partial |
| NFR-A-03 | Graceful LLM degradation | Future: chaos test | Planned (no LLM in Phase 3A) |
| NFR-A-04 | Exchange API failure handling | `external/test_binance_client.py`, `external/test_binance_sandbox_client.py` | Covered |
| NFR-SEC-01 | TLS 1.2+ in transit | Future: SSL Labs scan | Planned |
| NFR-SEC-02 | AES-256-GCM credential encryption | `core/test_encryption.py`, `services/test_credential_service.py` | Covered |
| NFR-SEC-03 | Reject withdrawal-capable keys | `services/test_credential_service.py` | Covered |
| NFR-SEC-04 | JWT RS256 verification | `api/test_auth_routes.py` | Covered |
| NFR-SEC-05 | RLS on user-owned tables | `db/test_provider_purge_migration.py` | Partial |
| NFR-SEC-06 | Audit trail for sensitive actions | Conditional future: `test_audit_logs.py` after audit runtime is implemented | Planned |
| NFR-SEC-07 | No secrets in repo | `security/test_secret_hygiene.py` | Covered |
| NFR-SEC-09 | OWASP Top 10 baseline | Future: OWASP ZAP | Planned |
| NFR-PR-01 | Minimum PII storage | Code review | Manual |
| NFR-PR-03 | API key never in cleartext responses | `services/test_credential_service.py`, `security/test_secret_hygiene.py` | Covered |
| NFR-PR-04 | LLM payload not stored verbatim | Future: code review after LLM integration | Planned (no LLM in Phase 3A) |
| NFR-M-01 | Backend coverage >= 80% | `pytest --cov=src/apps --cov-report=term-missing` | Covered (92%) |
| NFR-M-02 | Frontend `tsc --noEmit` passes | `npm run build` in CI | Covered |
| NFR-M-03 | OpenAPI source of truth | `api/test_binance_sandbox_openapi.py`, bot route OpenAPI assertions | Partial |
| NFR-M-04 | Forward-only migrations | `db/test_provider_purge_migration.py` | Covered |
| NFR-T-01 | Live trading disabled by default | `core/test_binance_sandbox_config.py`, `core/test_app_config.py` | Covered |
| NFR-T-02 | Withdrawal never available | `services/test_credential_service.py` | Covered |
| NFR-DEP-01 | Backend runs on Python 3.12 container | `.github/workflows/backend.yml` (python-version: 3.12) | Covered |
| NFR-DEP-02 | Frontend builds to static assets | `.github/workflows/frontend.yml` (npm run build) | Covered |

## 7. Test Execution Quick Reference

### Backend

```bash
# Full suite
python -m pytest src/apps/tests/ -v

# With coverage
python -m pytest src/apps/tests/ -v --cov=src/apps --cov-report=term-missing

# Security scan only
python -m pytest src/apps/tests/security/test_secret_hygiene.py -v

# Single test category
python -m pytest src/apps/tests/api/ -v
python -m pytest src/apps/tests/services/ -v
python -m pytest src/apps/tests/external/ -v
python -m pytest src/apps/tests/core/ -v

# Lint
ruff check src/apps src/db
```

### Frontend

```bash
cd src/web

# Full suite
npm run test

# With Vitest UI (interactive)
npx vitest --ui

# Single file
npx vitest run src/features/bots/bots-page.test.tsx

# Lint
npm run lint

# Type check
npx tsc -b
```

### Manual API

```
1. Open Bruno and load the "TradingClaw API" collection
2. Select the "local" environment
3. Set secret variables (jwt, supabase_url, etc.)
4. Run request folders sequentially: 01_Health → 09_Tutor
```

See [`bruno-testing.md`](bruno-testing.md) for the full guide.

## 8. Reporting and CI Gates

### CI Gate Summary

| Gate | Backend CI | Frontend CI |
| --- | --- | --- |
| Lint | `ruff check` | `npm run lint` |
| Tests | `pytest src/apps/tests -q` | `npm run test` |
| Type check | N/A (Python is dynamically typed; ruff covers lint) | `tsc -b` (part of `npm run build`) |
| Build | N/A | `npm run build` |
| Coverage | Planned: `--cov` with threshold | Planned: vitest coverage |

### Local Coverage Reporting

```bash
# Backend HTML report
python -m pytest src/apps/tests/ --cov=src/apps --cov-report=html
# Open htmlcov/index.html

# Frontend (if configured with @vitest/coverage-v8)
cd src/web && npx vitest run --coverage
```

## 9. Test Data and Fixtures

### 9.1 Backend Fake Repositories

All backend tests use in-memory fakes defined in [`src/apps/tests/conftest.py`](../../src/apps/tests/conftest.py):

| Fixture | Purpose |
| --- | --- |
| `FakeProfileRepository` | In-memory profile store keyed by `user_id` |
| `FakeAgentResultRepository` | In-memory agent result store |
| `FakeCredentialRepository` | In-memory credential store keyed by `(user_id, exchange_name)` |
| `FakeBinanceSandboxClient` | Offline Binance Testnet fake returning canned order/balance/kline data |
| `FakeExchangeClient` | In-memory exchange client with canned ticker, assets, and OHLCV data |
| `create_test_jwt()` | Generates HS256 JWTs for test authentication |
| `USER_A_ID` / `USER_B_ID` | Deterministic UUIDs for multi-user isolation tests |

### 9.2 Frontend Test Utilities

Located in [`src/web/src/test/`](../../src/web/src/test/):

| Utility | Purpose |
| --- | --- |
| `api-test-utils.ts` | `installApiMock()` / `restoreApiMock()` for intercepting Axios requests |
| `auth-test-utils.ts` | `seedStoredAuthSession()` / `clearStoredAuthSession()` for Supabase auth state |
| `websocket-test-utils.ts` | `FakeWebSocket` class and `installFakeWebSocket()` for WebSocket simulation |
| `setup.ts` | Global setup that silences React Router future flag warnings |

### 9.3 Bruno Environment Variables

The `local` environment (`bruno/TradingClaw API/environments/local.bru`) defines:

- **Public vars**: `base_url`, `api_prefix`, `symbol`, `interval`, `limit`, order parameters
- **Secret vars** (set locally per user): `supabase_url`, `jwt`, `supabase_anon_key`, `user_email`, `user_password`, `agent_api_key`, `binance_testnet_api_key`, `binance_testnet_secret_key`

Secret variables must never be committed to the repository.

## 10. Known Gaps and Future Work

| Gap | NFR | Priority | Plan |
| --- | --- | --- | --- |
| No load/performance testing | NFR-P-01 through NFR-P-06 | P0-P1 | k6 or Locust scripts in a future spec |
| No OWASP automated scanning | NFR-SEC-09 | P0 | OWASP ZAP in CI pipeline |
| No E2E browser testing | N/A | P2 | Playwright or Cypress when UI stabilizes |
| Backend coverage CI gate not enforced | NFR-M-01 | P0 | Done: Added `--cov-fail-under=80` to backend CI |
| Frontend coverage not measured in CI | N/A | P1 | Add `@vitest/coverage-v8` and report |
| Audit runtime not implemented | NFR-SEC-06 | P0 | Create audit service/repository in a future feature, then add `test_audit_logs.py` |
| Rate limiting tests | NFR-SEC-08 | P1 | After `slowapi` middleware is implemented |
| LLM chaos/fallback tests | NFR-A-03 | P0 | After LLM provider abstraction is built |

## 11. RiskGuard Behavioral Anomaly (PA5)

Tests for the Isolation Forest behavioral gate (FOMO / revenge / overtrading),
the pre-order alert, and the Psychology Score.

### 11.1 Automated layers (pytest — run in `backend.yml`)

| Layer | File |
| --- | --- |
| Feature contract (numpy-free) | `src/apps/tests/test_features_contract.py` |
| FeatureExtractor helpers | `src/apps/tests/services/test_feature_extractor.py` |
| RiskGuardAgent classify / fail-open | `src/apps/tests/services/test_risk_guard_agent.py` |
| `/ml/risk-guard/evaluate` route | `src/apps/tests/api/test_risk_guard_route.py` |
| Order gate 409 / confirm / fail-open | `src/apps/tests/api/test_sandbox_risk_gate.py` |
| Psychology logs + score | `src/apps/tests/api/test_psychology_routes.py` |
| Migration 008 static checks | `src/apps/tests/db/test_user_psychology_logs_migration.py` |

> The model training / evaluation (`src/ml/*`, `notebooks/evaluate_model.ipynb`)
> runs locally only (`conda activate DeepML`); it is **not** part of backend CI,
> which never installs `src/requirements-ml.txt`. The shared feature contract
> `src/ml/features.py` is numpy-free precisely so the backend layers above import
> it without those deps.

### 11.2 Deterministic fixtures

`docs/testing/riskguard-fixture-vectors.csv` — feature vectors with known labels,
used as both the Katalon data file and the Bruno bodies (`12_RiskGuard`):

- `fomo_vector` = `[1,120,0,0.0,1.0,4.5,0.90,1,21]` → `is_anomaly:1, flag:"fomo"`
- `revenge_vector` = `[9,45,3,-8.4,2.7,0.2,0.85,0,2]` → `is_anomaly:1, flag:"revenge"`
- `normal_vector` = `[1,3600,0,1.2,1.0,0.3,0.10,0,14]` → `is_anomaly:0`

Verified against the deployed `isolation_forest.joblib`.

### 11.3 Use-case A — Place Order with Anomaly Alert (Katalon)

| ID | Scenario | Pass criteria |
| --- | --- | --- |
| A1 | FOMO detected, user cancels | `409 RISK_ALERT`; `risk-alert-modal` shows `FOMO`; order NOT created |
| A2 | FOMO detected, user confirms | `risk-alert-confirm-btn` → `confirmed:true` → `201`; `user_psychology_logs` row with `overridden` |
| A3 | Revenge trade detected | `409`, flag `revenge` |
| A4 | Normal order passes | `201` directly, NO modal |
| A5 | ML service down → fail-open | `201` (degraded), no block, degraded event logged |

Katalon frontend selectors (in `order-panel.tsx`): `order-submit-btn`,
`risk-alert-modal`, `risk-alert-flag`, `risk-alert-confirm-btn`,
`risk-alert-cancel-btn`.

### 11.4 Use-case B — View Psychology Score (Katalon)

| ID | Scenario | Pass criteria |
| --- | --- | --- |
| B1 | Clean history | `GET /psychology/score` ≥ 80; `psychology-score-value` rendered |
| B2 | Score drops after flags | Lower than B1; flags include `fomo`, `revenge` |
| B3 | Empty state | `state:"empty"`, `score:75`, no crash |
| B4 | Auth required | `401` without JWT |

Katalon selector: `psychology-score-value` (Reports page).

### 11.5 Bruno smoke (`bruno/TradingClaw API/12_RiskGuard/`)

`Evaluate FOMO / Revenge / Normal Vector`, `Get Psychology Score`,
`Sync Psychology Log` — backend Web Service objects for Katalon.
