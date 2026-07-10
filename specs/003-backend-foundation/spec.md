# Feature Specification: Backend Foundation (Phase 1)

**Feature Branch**: `feat/backend`

**Created**: 2026-05-23

**Status**: Draft

**Input**: User description: "Phase 1: Backend Foundation — Initialize FastAPI backend project under src/apps, create basic REST CRUD APIs for User Profile and LangGraph Agent communication endpoints, and create API-key management endpoints for encrypted Binance/VNDirect credential storage."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Backend Project Bootstrap (Priority: P1)

A developer clones the TradingClaw repository and wants to start the FastAPI backend locally. They run a single command and get a healthy FastAPI app with Swagger docs, health check, CORS, and the `/api/v1` prefix working. No existing backend code exists — `src/apps/` is currently empty.

**Why this priority**: Nothing else can be built until the project skeleton exists with working configuration, dependency management, and a runnable entry point.

**Independent Test**: Can be fully tested by running `uvicorn src.apps.main:app --reload` and verifying `/health` returns `200 OK` with a JSON body. Delivers a deployable, if minimal, backend.

**Acceptance Scenarios**:

1. **Given** an empty `src/apps/` directory, **When** a developer installs dependencies and runs `uvicorn src.apps.main:app --reload`, **Then** the server starts on port 8000 and `GET /health` returns `{"status": "healthy"}`.
2. **Given** the backend is running, **When** a developer opens `http://localhost:8000/docs`, **Then** the Swagger UI renders with the correct API title and version.
3. **Given** the backend is running, **When** a request arrives from an origin not listed in `CORS_ORIGINS`, **Then** the response lacks CORS headers and the request is rejected.
4. **Given** the backend is running, **When** no `SUPABASE_URL` or `SUPABASE_SERVICE_ROLE_KEY` is configured, **Then** the app logs a clear error message at startup but does not crash — it starts in degraded mode.

---

### User Story 2 - User Profile CRUD (Priority: P1)

An authenticated user creates, reads, updates, and deletes their own profile through REST endpoints. The profile stores basic information (full name, email, risk level, investment goal, onboarding status). All operations are scoped by the JWT `sub` claim — no user can access another user's profile.

**Why this priority**: Profile is the foundational entity that all other features depend on (credentials, orders, agents all reference `user_id`).

**Independent Test**: Can be fully tested by authenticating with a valid Supabase JWT, creating a profile, reading it, updating a field, and deleting it. Delivers standalone user management.

**Acceptance Scenarios**:

1. **Given** a valid Supabase JWT for user A, **When** user A calls `POST /api/v1/profiles/me` with `{"full_name": "Demo User", "risk_level": "medium"}`, **Then** a profile is created and the response contains the profile with `user_id` matching the JWT `sub`.
2. **Given** user A has a profile, **When** user A calls `GET /api/v1/profiles/me`, **Then** the response contains user A's profile data.
3. **Given** user A has a profile, **When** user A calls `PATCH /api/v1/profiles/me` with `{"risk_level": "aggressive"}`, **Then** the profile is updated and the response reflects the change.
4. **Given** user A has a profile, **When** user A calls `DELETE /api/v1/profiles/me`, **Then** the profile is deleted and subsequent `GET /api/v1/profiles/me` returns 404.
5. **Given** no valid JWT is provided, **When** any profile endpoint is called, **Then** the response is `401 Unauthorized`.
6. **Given** a valid JWT but no profile exists yet, **When** user calls `GET /api/v1/profiles/me`, **Then** the response is `404 Not Found`.

---

### User Story 3 - LangGraph Agent Communication Endpoints (Priority: P2)

A LangGraph agent (running as an external process) sends AI analysis results to the backend via a dedicated ingestion endpoint. The frontend retrieves these results scoped to the authenticated user. These endpoints use a separate auth mechanism (`X-Agent-Api-Key`) for the ingestion side, and Supabase JWT for the user-facing retrieval side.

**Why this priority**: Enables the AI pipeline to persist results to the backend even before the full agent logic is implemented. This is the communication contract between agents and the backend.

**Independent Test**: Can be tested by sending a POST with a valid agent API key and verifying the result is stored, then retrieving it with a user JWT.

**Acceptance Scenarios**:

1. **Given** a valid `X-Agent-Api-Key`, **When** an agent calls `POST /api/v1/agent-results` with `{"user_id": "...", "agent_name": "insight", "summary": "BTC bullish", "payload": {...}}`, **Then** the result is stored in the database and a `201 Created` response is returned.
2. **Given** a valid Supabase JWT for user A, **When** user A calls `GET /api/v1/agent-results/me`, **Then** only results belonging to user A are returned.
3. **Given** an invalid or missing `X-Agent-Api-Key` in a non-development environment, **When** the ingestion endpoint is called, **Then** the response is `403 Forbidden`.
4. **Given** the environment is `development`, **When** the ingestion endpoint is called without an API key, **Then** the request is accepted (dev convenience).

---

### User Story 4 - Exchange Credential Management (Priority: P2)

An authenticated user securely stores their Binance or VNDirect API key and secret key. The keys are encrypted at rest using Fernet encryption. When retrieved, only masked metadata is returned — never the raw secret values. The user can verify, rotate, or delete their credentials.

**Why this priority**: Required before any market data fetching, portfolio sync, or order execution can work. Also establishes the critical security pattern for credential handling.

**Independent Test**: Can be tested by storing a credential, verifying it is encrypted in the database, reading it back (confirming masking), rotating it, and deleting it.

**Acceptance Scenarios**:

1. **Given** a valid JWT for user A, **When** user A calls `PUT /api/v1/credentials/binance` with `{"api_key": "test-key", "secret_key": "test-secret", "key_label": "my binance"}`, **Then** the credentials are encrypted and stored, and the response contains `exchange_name`, `key_label`, `created_at` — but NOT `api_key` or `secret_key`.
2. **Given** user A has stored Binance credentials, **When** user A calls `GET /api/v1/credentials`, **Then** the response lists `[{exchange_name: "binance", key_label: "my binance", ...}]` without any secret material.
3. **Given** user A has stored Binance credentials, **When** user A calls `GET /api/v1/credentials/binance`, **Then** the response contains masked metadata (e.g., `key_label`, `created_at`, `updated_at`) but NO raw API key or secret key values.
4. **Given** user A has stored credentials, **When** user A calls `PUT /api/v1/credentials/binance` again with new keys, **Then** the credentials are rotated (old values replaced with new encrypted values).
5. **Given** user A has stored credentials, **When** user A calls `DELETE /api/v1/credentials/binance`, **Then** the credentials are permanently deleted.
6. **Given** user A has stored credentials, **When** user B (different JWT) calls `GET /api/v1/credentials`, **Then** user B does NOT see user A's credentials.
7. **Given** no JWT is provided, **When** any credential endpoint is called, **Then** the response is `401 Unauthorized`.
8. **Given** user A stores credentials with withdrawal permission detected, **When** the system verifies the credentials, **Then** a warning is returned that withdrawal-capable keys are not recommended.

---

### Edge Cases

- What happens when a user tries to create a profile that already exists? → Return `409 Conflict`.
- What happens when a user tries to access credentials for an exchange they haven't stored? → Return `404 Not Found`.
- What happens when the `CREDENTIAL_ENCRYPTION_KEY` environment variable is missing? → The app must raise a clear startup error; do not silently store unencrypted credentials.
- What happens when a Supabase JWT is expired or malformed? → Return `401 Unauthorized` with a descriptive error message.
- What happens when the database is unreachable? → Return `503 Service Unavailable` from the health endpoint; all other endpoints return `500 Internal Server Error`.
- What happens when a credential is stored with an empty API key or secret key? → Return `422 Unprocessable Entity` with a validation error.
- What happens when the agent ingestion endpoint receives malformed JSON? → Return `422 Unprocessable Entity`.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST provide a health check endpoint (`GET /health`) that returns the application status, version, and environment.
- **FR-002**: System MUST enforce Supabase JWT authentication on all user-facing endpoints via the `Authorization: Bearer <jwt>` header.
- **FR-003**: System MUST derive `user_id` exclusively from the JWT `sub` claim — never from request bodies.
- **FR-004**: System MUST provide REST CRUD endpoints for user profiles (`GET`, `POST`, `PATCH`, `DELETE` on `/api/v1/profiles/me`).
- **FR-005**: System MUST scope all profile operations to the authenticated user — no cross-user data access.
- **FR-006**: System MUST provide an agent result ingestion endpoint (`POST /api/v1/agent-results`) authenticated via `X-Agent-Api-Key` header.
- **FR-007**: System MUST provide a user-facing agent result retrieval endpoint (`GET /api/v1/agent-results/me`) returning only the authenticated user's results.
- **FR-008**: System MUST skip the `X-Agent-Api-Key` check when `ENVIRONMENT=development` for developer convenience.
- **FR-009**: System MUST provide REST endpoints for exchange credential management (`GET`, `PUT`, `DELETE` on `/api/v1/credentials` and `/api/v1/credentials/{exchange_name}`).
- **FR-010**: System MUST encrypt exchange API keys and secret keys at rest using Fernet encryption before storing them.
- **FR-011**: System MUST never return raw API key or secret key values in any API response — only masked metadata (`key_label`, `exchange_name`, timestamps).
- **FR-012**: System MUST validate that exchange credentials are non-empty before storing them.
- **FR-013**: System MUST support credential rotation via `PUT` — replacing old encrypted values with new ones.
- **FR-014**: System MUST enforce CORS policy based on the `CORS_ORIGINS` environment variable.
- **FR-015**: System MUST load all configuration from environment variables — never hardcode secrets, keys, or connection strings.
- **FR-016**: System MUST return `401 Unauthorized` for any request with a missing, expired, or invalid JWT.
- **FR-017**: System MUST return `409 Conflict` when a user tries to create a profile that already exists.
- **FR-018**: System MUST return `404 Not Found` when accessing a profile or credential that does not exist.

### Non-Functional Requirements

- **NFR-001**: All authenticated endpoints must respond within 500ms under normal conditions.
- **NFR-002**: The backend must start and serve requests within 5 seconds locally.
- **NFR-003**: Unit test coverage must be ≥80% on service and route layers.
- **NFR-004**: The codebase must be structured under `src/apps/` using the layered architecture (schemas → services → repositories → routes).
- **NFR-005**: No secret value (API key, JWT secret, Fernet key, database URL) may appear in source code or documentation as a hardcoded literal.
- **NFR-006**: `LIVE_TRADING_ENABLED` must default to `false` in all environments. This feature does not implement order execution, but the configuration must be established.

### API Endpoint List (Phase 1 Scope)

| Endpoint | Method | Auth | Purpose |
| --- | --- | --- | --- |
| `/health` | GET | Public | Health check |
| `/api/v1/profiles/me` | GET | Supabase JWT | Read own profile |
| `/api/v1/profiles/me` | POST | Supabase JWT | Create own profile |
| `/api/v1/profiles/me` | PATCH | Supabase JWT | Update own profile |
| `/api/v1/profiles/me` | DELETE | Supabase JWT | Delete own profile |
| `/api/v1/agent-results` | POST | X-Agent-Api-Key | Ingest agent result |
| `/api/v1/agent-results/me` | GET | Supabase JWT | Read own agent results |
| `/api/v1/credentials` | GET | Supabase JWT | List own exchange credentials (masked) |
| `/api/v1/credentials/{exchange_name}` | GET | Supabase JWT | Read one exchange credential (masked) |
| `/api/v1/credentials/{exchange_name}` | PUT | Supabase JWT | Store or rotate exchange credential |
| `/api/v1/credentials/{exchange_name}` | DELETE | Supabase JWT | Delete exchange credential |

### Proposed `src/apps/` Module Structure

```
src/apps/
├── __init__.py
├── main.py                        # FastAPI app factory, health route, router registration
├── core/
│   ├── __init__.py
│   ├── config.py                  # Pydantic Settings (env var loading)
│   └── encryption.py              # Fernet encryption/decryption utility
├── dependencies/
│   ├── __init__.py
│   ├── auth.py                    # Supabase JWT verification, get_current_user
│   ├── agent_auth.py              # X-Agent-Api-Key verification
│   └── supabase.py                # Supabase client factory
├── api/
│   ├── __init__.py
│   └── routes/
│       ├── __init__.py
│       ├── health.py              # GET /health
│       ├── profiles.py            # /api/v1/profiles/me
│       ├── agent_results.py       # /api/v1/agent-results
│       └── credentials.py         # /api/v1/credentials
├── schemas/
│   ├── __init__.py
│   ├── health.py                  # HealthResponse
│   ├── profiles.py                # ProfileCreate, ProfileUpdate, ProfileResponse
│   ├── agent_results.py           # AgentResultCreate, AgentResultResponse
│   └── credentials.py             # CredentialCreate, CredentialResponse (masked)
├── services/
│   ├── __init__.py
│   ├── profile_service.py         # Profile CRUD business logic
│   ├── agent_result_service.py    # Agent result persistence
│   └── credential_service.py      # Credential encryption, storage, masking
├── repositories/
│   ├── __init__.py
│   ├── profile_repository.py      # Supabase user_profiles table access
│   ├── agent_result_repository.py # Supabase agent_results table access
│   └── credential_repository.py   # Supabase exchange_credentials table access
└── tests/
    ├── __init__.py
    ├── conftest.py                # Shared fixtures (fake repos, test JWT)
    ├── test_health.py
    ├── test_profiles.py
    ├── test_agent_results.py
    ├── test_credentials.py
    └── test_auth.py
```

### Data Model Proposal

#### `user_profiles` (existing in `src/db/001_backend_tables.sql`)

| Column | Type | Constraints |
| --- | --- | --- |
| `id` | UUID | PK, default gen_random_uuid() |
| `user_id` | UUID | NOT NULL, UNIQUE, references auth.users |
| `full_name` | TEXT | |
| `email` | TEXT | |
| `risk_level` | TEXT | |
| `investment_goal` | TEXT | |
| `onboarding_completed` | BOOLEAN | default false |
| `user_state` | JSONB | default '{}' |
| `created_at` | TIMESTAMPTZ | default now() |
| `updated_at` | TIMESTAMPTZ | default now() |

RLS: `auth.uid() = user_id`

#### `exchange_credentials` (existing in `src/db/001_backend_tables.sql`)

| Column | Type | Constraints |
| --- | --- | --- |
| `id` | UUID | PK, default gen_random_uuid() |
| `user_id` | UUID | NOT NULL, references auth.users |
| `exchange_name` | TEXT | NOT NULL |
| `encrypted_api_key` | TEXT | NOT NULL |
| `encrypted_secret_key` | TEXT | NOT NULL |
| `key_label` | TEXT | |
| `metadata` | JSONB | default '{}' |
| `created_at` | TIMESTAMPTZ | default now() |
| `updated_at` | TIMESTAMPTZ | default now() |

RLS: Revoked for `anon`/`authenticated`. Backend uses service role and always filters by `user_id`.
UNIQUE: `(user_id, exchange_name)`

#### `agent_results` (existing in `src/db/001_backend_tables.sql`)

| Column | Type | Constraints |
| --- | --- | --- |
| `id` | UUID | PK, default gen_random_uuid() |
| `user_id` | UUID | NOT NULL |
| `agent_name` | TEXT | NOT NULL |
| `asset_symbol` | TEXT | |
| `insight_type` | TEXT | |
| `summary` | TEXT | |
| `recommendation` | TEXT | |
| `confidence_score` | FLOAT | |
| `payload` | JSONB | default '{}' |
| `created_at` | TIMESTAMPTZ | default now() |

RLS: Authenticated users can read only their own results. Inserts via service role.

### Supabase Auth/IAM Assumptions

1. Authentication is handled by Supabase Auth — the backend does NOT implement signup/signin.
2. The frontend obtains JWTs from Supabase and sends them in `Authorization: Bearer <jwt>` headers.
3. The backend verifies JWTs using RS256 via JWKS fetched from the Supabase project URL.
4. The `sub` claim in the JWT is the `user_id` used for all data scoping.
5. The Supabase service role key is used server-side for database operations that bypass RLS.
6. RLS policies on the database provide defense-in-depth — even if the backend has a bug, RLS prevents cross-user data access.

### API Key Security Requirements

1. Exchange API keys and secret keys MUST be encrypted using Fernet (AES-256-GCM) before storage.
2. The `CREDENTIAL_ENCRYPTION_KEY` MUST be loaded from an environment variable — never hardcoded.
3. API responses for credentials MUST exclude `encrypted_api_key` and `encrypted_secret_key` — only return `key_label`, `exchange_name`, `created_at`, `updated_at`.
4. Credential operations MUST be scoped to the authenticated user via `user_id` from JWT.
5. Credential create/update/delete operations SHOULD be logged to `audit_logs` (if table exists) or at minimum to application logs.
6. The agent ingestion API key (`AGENT_INGEST_API_KEY`) MUST be checked on non-development environments.

### Unit Test Requirements

| Test File | Coverage |
| --- | --- |
| `test_health.py` | Health endpoint returns 200, correct JSON shape |
| `test_profiles.py` | Create, read, update, delete profile; 401 without JWT; 409 on duplicate; 404 on missing |
| `test_agent_results.py` | Ingest with valid key; reject without key (non-dev); retrieve scoped by user_id |
| `test_credentials.py` | Store encrypted; read masked; rotate; delete; 401 without JWT; 404 on missing exchange; cross-user isolation |
| `test_auth.py` | Valid JWT accepted; expired JWT rejected; malformed JWT rejected; missing JWT rejected |

All tests must use **fake repositories** (in-memory) — no real Supabase connection required for unit tests.

### Demo Requirements

Provide a runnable demo that:

1. Starts the backend with `uvicorn src.apps.main:app --reload`
2. Demonstrates health check via `curl http://localhost:8000/health`
3. Demonstrates profile CRUD via curl commands with a Supabase JWT
4. Demonstrates credential storage and masked retrieval via curl
5. Demonstrates agent result ingestion and retrieval
6. Documents all curl commands in `docs/backend/testing/demo-guide.md`

### Documentation Update Requirements

| Document | Action |
| --- | --- |
| `docs/backend/getting-started.md` | Update with actual setup commands once project skeleton exists |
| `docs/backend/api/endpoints.md` | Mark Phase 1 endpoints as "Implemented" |
| `docs/backend/services/auth-iam.md` | Update with actual code references once auth module exists |
| `docs/backend/testing/testing-strategy.md` | Add Phase 1 test files to the test organization section |
| `docs/backend/testing/demo-guide.md` | Add working curl commands for Phase 1 demo |

### Key Entities

- **User Profile**: Represents a TradingClaw user's metadata — name, email, risk preferences, onboarding state. One profile per authenticated user.
- **Exchange Credential**: Encrypted storage of a user's exchange API key and secret key. One credential per user per exchange.
- **Agent Result**: AI analysis output from LangGraph agents, stored for user-facing retrieval. Multiple results per user.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A developer can clone the repo, install dependencies, and have a running backend with Swagger docs within 5 minutes.
- **SC-002**: All 11 Phase 1 endpoints respond correctly with proper auth enforcement — verified by the test suite.
- **SC-003**: Exchange API keys stored in the database are always encrypted — never stored as plaintext. Verified by direct database inspection.
- **SC-004**: No API response for credentials contains raw `api_key` or `secret_key` values — verified by test assertions on every credential response.
- **SC-005**: Cross-user data isolation is enforced — user A cannot read user B's profile, credentials, or agent results. Verified by cross-user test cases.
- **SC-006**: Unit test coverage is ≥80% on `src/apps/services/` and `src/apps/api/routes/`. Verified by `pytest --cov`.
- **SC-007**: All configuration comes from environment variables — `grep -r` for hardcoded secrets in `src/apps/` returns zero matches.
- **SC-008**: The backend starts and responds to health checks within 5 seconds in development mode.

## Assumptions

- Supabase Auth is already configured and the frontend can obtain valid JWTs. This feature does not implement user registration or login.
- The database tables (`user_profiles`, `exchange_credentials`, `agent_results`) already exist in `src/db/001_backend_tables.sql`. No new migrations are needed for Phase 1.
- Python 3.12+ is the target runtime. Dependencies will be managed via `requirements.txt`.
- The frontend is a Vite + React 19 + TypeScript application (not Next.js).
- WebSocket streaming, BackgroundTasks, order execution, smart orders, and market data endpoints are explicitly OUT OF SCOPE for Phase 1.
- `LIVE_TRADING_ENABLED=false` is established in configuration but no trading logic is implemented.
- The credential verification endpoint (`POST /api/v1/credentials/{exchange_name}/verify`) is OUT OF SCOPE for Phase 1 — it requires exchange connector integration.
