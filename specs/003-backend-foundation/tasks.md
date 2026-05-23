# Tasks: Backend Foundation (Phase 1)

**Input**: Design documents from `specs/003-backend-foundation/`

**Prerequisites**: plan.md ✅, spec.md ✅, research.md ✅, data-model.md ✅, quickstart.md ✅

**Tests**: Included — spec requires unit tests with ≥80% coverage (NFR-003), test files are listed in spec.

**Organization**: Tasks grouped by user story for independent implementation and testing.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1, US2, US3, US4)
- Exact file paths in every description

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Create the project skeleton, install dependencies, establish configuration.

- [x] T001 Create `requirements.txt` at repo root with pinned dependencies: fastapi, uvicorn, pydantic, pydantic-settings, python-dotenv, supabase, PyJWT[crypto], cryptography, httpx, pytest, pytest-asyncio, pytest-cov
  - **Expected output**: `requirements.txt` exists, `pip install -r requirements.txt` succeeds
  - **Test**: `pip install -r requirements.txt` exits 0
  - **Docs**: N/A

- [x] T002 Create `.env.example` at repo root with all Phase 1 env vars (no real secrets, `LIVE_TRADING_ENABLED=false`)
  - **Expected output**: `.env.example` with placeholder values matching `docs/backend/deployment/environment-variables.md`
  - **Test**: File contains `LIVE_TRADING_ENABLED=false`, no real secrets
  - **Docs**: N/A

- [x] T003 [P] Create package init files: `src/apps/__init__.py`, `src/apps/core/__init__.py`, `src/apps/dependencies/__init__.py`, `src/apps/api/__init__.py`, `src/apps/api/routes/__init__.py`, `src/apps/schemas/__init__.py`, `src/apps/services/__init__.py`, `src/apps/repositories/__init__.py`, `src/apps/tests/__init__.py`
  - **Expected output**: All `__init__.py` files exist (empty), `from src.apps import ...` is importable
  - **Test**: `python -c "import src.apps"` succeeds
  - **Docs**: N/A

- [x] T004 [P] Create `src/apps/core/config.py` — `Settings(BaseSettings)` with all env vars: `APP_NAME`, `ENVIRONMENT`, `API_PREFIX`, `CORS_ORIGINS`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `CREDENTIAL_ENCRYPTION_KEY`, `AGENT_INGEST_API_KEY`, `LIVE_TRADING_ENABLED` (default `False`), `SUPABASE_JWT_SECRET` (optional). Use `SettingsConfigDict(env_file=".env")`.
  - **Expected output**: `Settings` class loads from env vars with correct types and defaults
  - **Test**: Instantiate `Settings()` with env vars set, verify types and defaults
  - **Docs**: N/A

- [x] T005 [P] Create `src/apps/core/encryption.py` — `encrypt(plaintext, key) → str` and `decrypt(ciphertext, key) → str` using `cryptography.fernet.Fernet`. Raise `ValueError` on invalid key.
  - **Expected output**: Functions encrypt/decrypt roundtrip correctly
  - **Test**: `assert decrypt(encrypt("hello", key), key) == "hello"`, invalid key raises `ValueError`
  - **Docs**: N/A

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Auth, Supabase client, app factory — MUST be complete before any user story.

**⚠️ CRITICAL**: No user story work can begin until this phase is complete.

- [x] T006 Create `src/apps/dependencies/auth.py` — `get_current_user(token) → UUID`. Verify Supabase JWT via RS256/JWKS (default) or HS256 fallback if `SUPABASE_JWT_SECRET` is set. Validate `iss`, `aud=authenticated`, `exp`. Extract `sub` as `user_id`. Raise `HTTPException(401)` on failure.
  - **Expected output**: Dependency function that returns `UUID` from valid JWT, raises 401 otherwise
  - **Test**: Valid JWT → UUID; expired/malformed/missing JWT → 401
  - **Docs**: N/A

- [x] T007 [P] Create `src/apps/dependencies/agent_auth.py` — `verify_agent_api_key(x_agent_api_key: str | None) → None`. Skip check when `ENVIRONMENT=development`. Raise `HTTPException(403)` if key invalid/missing in non-dev.
  - **Expected output**: Dependency that validates `X-Agent-Api-Key` header
  - **Test**: Valid key → pass; missing key (non-dev) → 403; missing key (dev) → pass
  - **Docs**: N/A

- [x] T008 [P] Create `src/apps/dependencies/supabase.py` — `get_supabase_client() → Client`. Factory using `SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY`. Return cached singleton.
  - **Expected output**: Function returns a Supabase `Client` instance
  - **Test**: Mock env vars, verify `Client` is created with correct URL/key
  - **Docs**: N/A

- [x] T009 Create `src/apps/main.py` — `create_app() → FastAPI`. Includes: app title from `APP_NAME`, CORS middleware from `CORS_ORIGINS`, health route inline (`GET /health → {"status":"healthy","environment":"..."}`), router registration for profiles/credentials/agent_results under `API_PREFIX`. App instance: `app = create_app()`.
  - **Expected output**: `uvicorn src.apps.main:app --reload` starts on port 8000, `GET /health` returns 200
  - **Test**: `GET /health` → 200 + JSON shape; Swagger at `/docs` renders
  - **Docs**: N/A

- [x] T010 Create `src/apps/schemas/health.py` — `HealthResponse(status: str, environment: str)` Pydantic model.
  - **Expected output**: Schema used by health route
  - **Test**: Covered by T009 health test
  - **Docs**: N/A

- [x] T011 Create `src/apps/tests/conftest.py` — Shared test fixtures: `FakeProfileRepository`, `FakeAgentResultRepository`, `FakeCredentialRepository` (all in-memory dict-based), `create_test_jwt(user_id) → str` helper, `test_app` fixture with dependency overrides, `async_client` fixture with `httpx.AsyncClient` + `ASGITransport`.
  - **Expected output**: `conftest.py` provides reusable fixtures for all test files
  - **Test**: Import fixtures succeed, `create_test_jwt` returns a decodable JWT
  - **Docs**: N/A

**Checkpoint**: Foundation ready — `uvicorn` starts, `/health` returns 200, JWT auth works, encryption works. User story implementation can begin.

---

## Phase 3: User Story 1 — Backend Project Bootstrap (Priority: P1) 🎯 MVP

**Goal**: Developer clones repo, runs `pip install` + `uvicorn`, gets working Swagger UI with health check.

**Independent Test**: `GET /health` returns `{"status":"healthy","environment":"development"}`, Swagger at `/docs` renders.

### Tests for User Story 1

- [x] T012 [US1] Create `src/apps/tests/test_health.py` — Tests: `GET /health` returns 200 with `{"status","environment"}` keys; health works without auth (public); response JSON matches `HealthResponse` schema.
  - **Expected output**: Test file with ≥3 test cases
  - **Test**: `pytest src/apps/tests/test_health.py -v` — all pass
  - **Docs**: N/A

### Implementation for User Story 1

- [x] T013 [US1] Verify full bootstrap: run `pip install -r requirements.txt`, then `uvicorn src.apps.main:app --reload`, then `curl http://localhost:8000/health`, then open `http://localhost:8000/docs`.
  - **Expected output**: Health returns 200, Swagger renders, CORS middleware active
  - **Test**: `pytest src/apps/tests/test_health.py -v` passes
  - **Docs**: N/A

**Checkpoint**: US1 complete — backend boots, health check works, Swagger renders. MVP deployable.

---

## Phase 4: User Story 2 — User Profile CRUD (Priority: P1)

**Goal**: Authenticated user creates, reads, updates, and deletes their own profile via REST endpoints.

**Independent Test**: Create profile with JWT → read it → update a field → delete it → confirm 404.

### Tests for User Story 2

- [x] T014 [US2] Create `src/apps/tests/test_profiles.py` — Tests: create profile → 201; create duplicate → 409; get profile → 200; get missing → 404; update profile → 200; update missing → 404; delete profile → 204; delete missing → 404; without JWT → 401; cross-user isolation (user B can't read user A's profile).
  - **Expected output**: Test file with ≥10 test cases using `FakeProfileRepository`
  - **Test**: `pytest src/apps/tests/test_profiles.py -v` — all pass after implementation
  - **Docs**: N/A

- [x] T015 [P] [US2] Create `src/apps/tests/test_auth.py` — Tests: valid JWT → 200; expired JWT → 401; malformed JWT → 401; missing JWT → 401.
  - **Expected output**: Test file with ≥4 test cases
  - **Test**: `pytest src/apps/tests/test_auth.py -v` — all pass after implementation
  - **Docs**: N/A

### Implementation for User Story 2

- [x] T016 [P] [US2] Create `src/apps/schemas/profiles.py` — `ProfileCreate(full_name: str | None, email: str | None, risk_level: Literal['low','medium','high'] | None, investment_goal: str | None)`, `ProfileUpdate` (all optional), `ProfileResponse` (includes `id`, `user_id`, `created_at`, `updated_at`, `onboarding_completed`, `user_state`).
  - **Expected output**: Pydantic models for profile create/update/response
  - **Test**: Instantiate each schema with valid/invalid data, verify validation
  - **Docs**: N/A

- [x] T017 [P] [US2] Create `src/apps/repositories/profile_repository.py` — `ProfileRepository` class with methods: `get_by_user_id(user_id) → dict | None`, `create(user_id, data) → dict`, `update(user_id, data) → dict | None`, `delete(user_id) → bool`. Uses Supabase `user_profiles` table via service role client.
  - **Expected output**: Repository class with 4 methods
  - **Test**: Covered by `FakeProfileRepository` in tests
  - **Docs**: N/A

- [x] T018 [US2] Create `src/apps/services/profile_service.py` — `ProfileService` class with methods: `get_profile(user_id) → ProfileResponse | None`, `create_profile(user_id, data) → ProfileResponse` (raises `HTTPException(409)` if exists), `update_profile(user_id, data) → ProfileResponse` (raises `HTTPException(404)`), `delete_profile(user_id)` (raises `HTTPException(404)`). Depends on `ProfileRepository`.
  - **Expected output**: Service class with business logic for CRUD + error handling
  - **Test**: Covered by `test_profiles.py`
  - **Docs**: N/A

- [x] T019 [US2] Create `src/apps/api/routes/profiles.py` — Router with 4 endpoints: `GET /api/v1/profiles/me` → 200 or 404; `POST /api/v1/profiles/me` → 201 or 409; `PATCH /api/v1/profiles/me` → 200 or 404; `DELETE /api/v1/profiles/me` → 204 or 404. All use `Depends(get_current_user)`. Register router in `main.py`.
  - **Expected output**: 4 working profile endpoints with auth enforcement
  - **Test**: `pytest src/apps/tests/test_profiles.py -v` — all pass
  - **Docs**: N/A

- [x] T020 [US2] Run `pytest src/apps/tests/test_profiles.py src/apps/tests/test_auth.py -v` — verify all profile and auth tests pass.
  - **Expected output**: All tests green
  - **Test**: Exit code 0
  - **Docs**: N/A

**Checkpoint**: US2 complete — profile CRUD works with full JWT auth. Users can manage their own profiles. Cross-user isolation enforced.

---

## Phase 5: User Story 3 — LangGraph Agent Communication (Priority: P2)

**Goal**: LangGraph agent ingests results via `X-Agent-Api-Key`; frontend retrieves results scoped to authenticated user.

**Independent Test**: POST agent result with valid API key → 201; GET results with user JWT → only that user's results.

### Tests for User Story 3

- [x] T021 [US3] Create `src/apps/tests/test_agent_results.py` — Tests: ingest with valid API key → 201; ingest without key (non-dev) → 403; ingest without key (dev mode) → 201; retrieve scoped by `user_id` → only user's results; retrieve without JWT → 401; response contains all expected fields.
  - **Expected output**: Test file with ≥6 test cases using `FakeAgentResultRepository`
  - **Test**: `pytest src/apps/tests/test_agent_results.py -v` — all pass after implementation
  - **Docs**: N/A

### Implementation for User Story 3

- [x] T022 [P] [US3] Create `src/apps/schemas/agent_results.py` — `AgentResultCreate(user_id: UUID, agent_name: str, asset_symbol: str, insight_type: str, summary: str, recommendation: Literal['buy','sell','hold','watch','none'] = 'none', confidence_score: float | None = None, payload: dict = {})`, `AgentResultResponse` (all fields + `id`, `created_at`).
  - **Expected output**: Pydantic models for agent result create/response
  - **Test**: Schema validation on valid/invalid payloads
  - **Docs**: N/A

- [x] T023 [P] [US3] Create `src/apps/repositories/agent_result_repository.py` — `AgentResultRepository` class with: `create(data) → dict`, `list_by_user_id(user_id, limit=50, offset=0) → list[dict]`. Uses Supabase `agent_results` table via service role.
  - **Expected output**: Repository class with 2 methods
  - **Test**: Covered by `FakeAgentResultRepository` in tests
  - **Docs**: N/A

- [x] T024 [US3] Create `src/apps/services/agent_result_service.py` — `AgentResultService` class with: `ingest_result(data) → AgentResultResponse`, `list_results(user_id, limit, offset) → list[AgentResultResponse]`. Depends on `AgentResultRepository`.
  - **Expected output**: Service class with ingestion + retrieval logic
  - **Test**: Covered by `test_agent_results.py`
  - **Docs**: N/A

- [x] T025 [US3] Create `src/apps/api/routes/agent_results.py` — Router with 2 endpoints: `POST /api/v1/agent-results` → 201 (auth: `Depends(verify_agent_api_key)`); `GET /api/v1/agent-results/me` → 200 (auth: `Depends(get_current_user)`). Register router in `main.py`.
  - **Expected output**: 2 working agent result endpoints with appropriate auth
  - **Test**: `pytest src/apps/tests/test_agent_results.py -v` — all pass
  - **Docs**: N/A

- [x] T026 [US3] Run `pytest src/apps/tests/test_agent_results.py -v` — verify all agent result tests pass.
  - **Expected output**: All tests green
  - **Test**: Exit code 0
  - **Docs**: N/A

**Checkpoint**: US3 complete — agents can send results, users can retrieve only their own results.

---

## Phase 6: User Story 4 — Exchange Credential Management (Priority: P2)

**Goal**: Authenticated user securely stores/reads/rotates/deletes encrypted exchange credentials. No raw secret values ever appear in responses.

**Independent Test**: PUT credential → verify encrypted in repo; GET credential → verify `api_key`/`secret_key` absent from response; PUT again → verify rotation; DELETE → verify removal.

### Tests for User Story 4

- [x] T027 [US4] Create `src/apps/tests/test_credentials.py` — Tests: store credential → encrypted in repository + masked in response; read single credential → no `api_key`/`secret_key` in response; list credentials → all masked; rotate credential → old values replaced; delete credential → 204; delete missing → 404; read missing exchange → 404; without JWT → 401; cross-user isolation; empty `api_key` → 422; empty `secret_key` → 422; invalid `exchange_name` → 422.
  - **Expected output**: Test file with ≥12 test cases using `FakeCredentialRepository`
  - **Test**: `pytest src/apps/tests/test_credentials.py -v` — all pass after implementation
  - **Docs**: N/A

### Implementation for User Story 4

- [x] T028 [P] [US4] Create `src/apps/schemas/credentials.py` — `CredentialCreate(api_key: SecretStr, secret_key: SecretStr, key_label: str | None = None)` with validator for non-empty values, `CredentialResponse(id: UUID, exchange_name: str, key_label: str | None, metadata: dict, created_at: datetime, updated_at: datetime)` — NO `api_key`/`secret_key` fields.
  - **Expected output**: Pydantic models with `SecretStr` input, masked response
  - **Test**: `CredentialResponse` schema does not have `api_key` or `secret_key` attributes
  - **Docs**: N/A

- [x] T029 [P] [US4] Create `src/apps/repositories/credential_repository.py` — `CredentialRepository` class with: `get_by_user_and_exchange(user_id, exchange_name) → dict | None`, `list_by_user(user_id) → list[dict]`, `upsert(user_id, exchange_name, encrypted_api_key, encrypted_secret_key, key_label, metadata) → dict`, `delete(user_id, exchange_name) → bool`. Uses service role (RLS revoked on `exchange_credentials`).
  - **Expected output**: Repository class with 4 methods using service role client
  - **Test**: Covered by `FakeCredentialRepository` in tests
  - **Docs**: N/A

- [x] T030 [US4] Create `src/apps/services/credential_service.py` — `CredentialService` class with: `store_credential(user_id, exchange_name, api_key, secret_key, key_label) → CredentialResponse` (encrypts via `core.encryption` before storage), `get_credential(user_id, exchange_name) → CredentialResponse | None`, `list_credentials(user_id) → list[CredentialResponse]`, `delete_credential(user_id, exchange_name)` (raises `HTTPException(404)`). MUST never return decrypted keys in response.
  - **Expected output**: Service with encryption integration, masked output
  - **Test**: Covered by `test_credentials.py`
  - **Docs**: N/A

- [x] T031 [US4] Create `src/apps/api/routes/credentials.py` — Router with 4 endpoints: `GET /api/v1/credentials` → 200; `GET /api/v1/credentials/{exchange_name}` → 200 or 404; `PUT /api/v1/credentials/{exchange_name}` → 200 (upsert); `DELETE /api/v1/credentials/{exchange_name}` → 204 or 404. All use `Depends(get_current_user)`. Validate `exchange_name` ∈ `{'binance', 'vndirect'}`. Register router in `main.py`.
  - **Expected output**: 4 working credential endpoints, fully masked responses
  - **Test**: `pytest src/apps/tests/test_credentials.py -v` — all pass
  - **Docs**: N/A

- [x] T032 [US4] Run `pytest src/apps/tests/test_credentials.py -v` — verify all credential tests pass.
  - **Expected output**: All tests green
  - **Test**: Exit code 0
  - **Docs**: N/A

**Checkpoint**: US4 complete — credentials encrypted at rest, never exposed in responses, cross-user isolation enforced.

---

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose**: Documentation updates, coverage verification, audit checks, demo validation.

- [x] T033 Run full test suite: `pytest src/apps/tests/ -v --cov=src/apps/services --cov=src/apps/api/routes --cov-report=term-missing --cov-fail-under=80`
  - **Expected output**: All tests pass, coverage ≥80% on services and routes
  - **Test**: Exit code 0
  - **Docs**: N/A

- [x] T034 [P] Run hardcoded secrets audit: `grep -rn "API_KEY\|SECRET\|PASSWORD\|ENCRYPTION_KEY" src/apps/ --include="*.py"` — verify no hardcoded secret values exist, only env var references
  - **Expected output**: Zero hardcoded secret literals in source code
  - **Test**: grep returns only env var references (e.g. `settings.CREDENTIAL_ENCRYPTION_KEY`), no actual values
  - **Docs**: N/A

- [x] T035 [P] Run credential masking audit: verify `src/apps/schemas/credentials.py` `CredentialResponse` class has NO `api_key` or `secret_key` field. Verify no route/service returns decrypted keys.
  - **Expected output**: Confirmed: no raw secret in any response path
  - **Test**: `grep -n "api_key\|secret_key" src/apps/schemas/credentials.py` shows only `CredentialCreate`, not `CredentialResponse`
  - **Docs**: N/A

- [x] T036 [P] Verify `LIVE_TRADING_ENABLED` defaults to `false` in `src/apps/core/config.py`: `grep "LIVE_TRADING_ENABLED" src/apps/core/config.py` shows `bool = False`
  - **Expected output**: Config has `LIVE_TRADING_ENABLED: bool = False`
  - **Test**: grep confirms default
  - **Docs**: N/A

- [x] T037 [P] Update `docs/backend/getting-started.md` — add Phase 1 setup instructions: `pip install -r requirements.txt`, `.env` setup from `.env.example`, `uvicorn src.apps.main:app --reload`
  - **Expected output**: Getting started doc has working setup commands
  - **Test**: Follow the instructions from scratch → backend starts
  - **Docs**: `docs/backend/getting-started.md` updated

- [x] T038 [P] Update `docs/backend/api/endpoints.md` — mark all 11 Phase 1 endpoints with "✅ Implemented" status in the endpoint table
  - **Expected output**: Endpoint table shows 11 implemented endpoints
  - **Test**: Visual check — all Phase 1 endpoints marked
  - **Docs**: `docs/backend/api/endpoints.md` updated

- [x] T039 [P] Update `docs/backend/services/auth-iam.md` — update code references to actual file paths: `src/apps/dependencies/auth.py`, `src/apps/dependencies/agent_auth.py`
  - **Expected output**: Auth doc references real implemented code paths
  - **Test**: All referenced files exist
  - **Docs**: `docs/backend/services/auth-iam.md` updated

- [x] T040 [P] Update `docs/backend/testing/testing-strategy.md` — add Phase 1 test files to the Test Organization section: `test_health.py`, `test_profiles.py`, `test_agent_results.py`, `test_credentials.py`, `test_auth.py`
  - **Expected output**: Testing strategy lists all Phase 1 test files
  - **Test**: All listed test files exist at the specified paths
  - **Docs**: `docs/backend/testing/testing-strategy.md` updated

- [x] T041 [P] Update `docs/backend/testing/demo-guide.md` — rewrite Demo 1 (Auth Flow) and Demo 2 (Exchange Onboarding) with actual working curl commands. Add health check demo as Demo 0.
  - **Expected output**: Demo guide has executable curl commands for all Phase 1 features
  - **Test**: Run each curl command against local backend → expected responses
  - **Docs**: `docs/backend/testing/demo-guide.md` updated

- [x] T042 Final validation: start backend with `uvicorn src.apps.main:app --reload`, execute demo guide curl commands, verify all 11 endpoints respond correctly, run full test suite, generate coverage report.
  - **Expected output**: All endpoints work, all tests pass, coverage ≥80%
  - **Test**: Full end-to-end validation
  - **Docs**: N/A

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1 (Setup)**: No dependencies — start immediately
- **Phase 2 (Foundational)**: Depends on Phase 1 completion — BLOCKS all user stories
- **Phase 3 (US1 Bootstrap)**: Depends on Phase 2 — minimal, mostly verification
- **Phase 4 (US2 Profiles)**: Depends on Phase 2 — can run parallel with US1
- **Phase 5 (US3 Agent Results)**: Depends on Phase 2 — can run parallel with US1/US2
- **Phase 6 (US4 Credentials)**: Depends on Phase 2 + T005 (encryption) — can run parallel with US1/US2/US3
- **Phase 7 (Polish)**: Depends on ALL user stories complete

### User Story Dependencies

```
Phase 1 (Setup)
    └─→ Phase 2 (Foundational)
           ├─→ Phase 3 (US1: Bootstrap) — independent
           ├─→ Phase 4 (US2: Profiles) — independent
           ├─→ Phase 5 (US3: Agent Results) — independent
           └─→ Phase 6 (US4: Credentials) — needs T005 encryption
                    └─→ Phase 7 (Polish) — needs all stories done
```

### Within Each User Story

1. Tests written FIRST (fail before implementation)
2. Schemas before repositories
3. Repositories before services
4. Services before routes
5. Route registration in `main.py`
6. Story verification checkpoint

### Parallel Opportunities

- **Phase 1**: T003, T004, T005 can run in parallel (different files)
- **Phase 2**: T006, T007, T008 can run in parallel (different files)
- **Phase 4**: T016, T017 can run in parallel (different files)
- **Phase 5**: T022, T023 can run in parallel (different files)
- **Phase 6**: T028, T029 can run in parallel (different files)
- **Phase 7**: T034–T041 can all run in parallel (different docs/checks)
- **Cross-phase**: US1, US2, US3, US4 can all start after Phase 2 (if team capacity allows)

---

## Parallel Example: User Story 4 (Credentials)

```bash
# Launch tests first:
Task T027: "Create test_credentials.py" — write tests, verify they fail

# Launch parallel schema + repository:
Task T028: "Create schemas/credentials.py"     # [P] — different file
Task T029: "Create repositories/credential_repository.py"  # [P] — different file

# Sequential service (depends on T028, T029):
Task T030: "Create services/credential_service.py"

# Sequential route (depends on T030):
Task T031: "Create api/routes/credentials.py"

# Verify:
Task T032: "Run pytest test_credentials.py" — all tests pass
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup (T001–T005)
2. Complete Phase 2: Foundational (T006–T011)
3. Complete Phase 3: US1 Bootstrap (T012–T013)
4. **STOP and VALIDATE**: `GET /health` → 200, Swagger renders
5. Deploy/demo if ready — minimal but functional backend

### Incremental Delivery

1. Setup + Foundational → Backend boots ✅
2. Add US1 (Bootstrap) → Health + Swagger ✅ → **MVP!**
3. Add US2 (Profiles) → User management ✅ → Deploy/Demo
4. Add US3 (Agent Results) → AI pipeline contract ✅ → Deploy/Demo
5. Add US4 (Credentials) → Secure exchange keys ✅ → Deploy/Demo
6. Polish → Docs, coverage, audit ✅ → **Phase 1 Complete**

### Parallel Team Strategy

With multiple developers after Phase 2:

- **Developer A**: US1 (Bootstrap) + US2 (Profiles) — P1 priority
- **Developer B**: US3 (Agent Results) + US4 (Credentials) — P2 priority
- **Developer C**: Docs (T037–T041) — can start early

---

## Notes

- [P] tasks = different files, no dependencies
- [Story] label maps task to specific user story for traceability
- `risk_level` uses `'low','medium','high'` (not `'moderate'`) per SQL constraint — see research.md R8
- `exchange_name` uses `'binance','vndirect'` per SQL constraint — see research.md R9
- All tests use fake repositories — no Supabase connection required
- `LIVE_TRADING_ENABLED=false` — established in config but no trading logic in Phase 1
- Credential verification endpoint (`POST /verify`) is OUT OF SCOPE — requires exchange connector
