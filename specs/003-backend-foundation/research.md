# Research: Backend Foundation (Phase 1)

**Feature**: `specs/003-backend-foundation`
**Date**: 2026-05-23

## R1: FastAPI project bootstrapping with Pydantic Settings

**Decision**: Use `pydantic-settings` v2 with `BaseSettings` for env var loading. Use `python-dotenv` for `.env` file support in development.

**Rationale**: Pydantic Settings provides type validation at startup, dotenv support, and environment-based override hierarchy. It's the FastAPI-recommended approach. All secrets are loaded from environment variables — no hardcoded defaults for sensitive values.

**Alternatives considered**:
- `python-decouple`: Simpler but lacks type validation and nested model support.
- `dynaconf`: More powerful but heavier than needed for this scope.
- Raw `os.environ`: No validation, no type coercion.

## R2: Supabase JWT verification without SDK lock-in

**Decision**: Use `PyJWT` with `cryptography` (for RS256) to verify Supabase-issued JWTs. Fetch JWKS from `{SUPABASE_URL}/auth/v1/.well-known/jwks.json` on startup (cached). Validate `iss`, `aud=authenticated`, `exp`, and extract `sub` as `user_id`.

**Rationale**: The `supabase-py` SDK is too heavy for just JWT verification and would couple us to their client. Using `PyJWT` directly gives us control over validation logic and keeps the dependency surface small. The JWKS approach is future-proof for key rotation.

**Fallback**: If JWKS is not available (local Supabase CLI), fall back to HS256 with `SUPABASE_JWT_SECRET`. This is controlled by the `SUPABASE_JWT_SECRET` env var — if set, HS256 is used; otherwise RS256 via JWKS.

**Alternatives considered**:
- `supabase-py` SDK: Heavy dependency, opinionated client, not needed for auth-only use.
- `python-jose`: Deprecated in favor of `PyJWT`.

## R3: Supabase client for database operations

**Decision**: Use `supabase-py` (the official Supabase Python client) for database operations via the PostgREST API. The service role key bypasses RLS. All queries filter by `user_id` from the JWT.

**Rationale**: PostgREST-based access is the standard Supabase pattern. Using the service role key server-side with explicit `user_id` filtering provides defense-in-depth alongside RLS policies.

**Alternatives considered**:
- Direct `asyncpg`: Better performance but requires managing connection pools and SQL strings directly. Overkill for Phase 1.
- `SQLAlchemy`: Heavy ORM dependency not aligned with Supabase's PostgREST model.

## R4: Fernet encryption for exchange credentials

**Decision**: Use `cryptography.fernet.Fernet` for symmetric encryption of API keys and secret keys. The Fernet key is loaded from `CREDENTIAL_ENCRYPTION_KEY` env var.

**Rationale**: Fernet provides authenticated encryption (AES-128-CBC + HMAC-SHA256). It's the standard Python library for symmetric encryption with built-in integrity verification. Key generation: `Fernet.generate_key()`.

**Note**: Fernet is technically AES-128-CBC + HMAC, not AES-256-GCM. The docs reference "AES-256-GCM via Fernet" which is a misnomer. The actual guarantee is: authenticated symmetric encryption with key integrity. This is sufficient for credential storage.

**Alternatives considered**:
- `nacl` (libsodium): Excellent but adds a C library dependency.
- Raw AES-GCM via `cryptography`: More control but requires nonce management.

## R5: Testing approach — fake repositories with httpx

**Decision**: Use `pytest` + `pytest-asyncio` + `httpx` (for async `TestClient`). All repository dependencies are injected via FastAPI's dependency injection — tests override them with in-memory fakes.

**Rationale**: FastAPI's DI system makes it trivial to swap real repositories with fakes. `httpx.AsyncClient` with `ASGITransport` provides full HTTP-level testing without starting a real server. No Supabase connection is needed for unit tests.

**Pattern**:
```python
# Override dependency in test
app.dependency_overrides[get_profile_repository] = lambda: FakeProfileRepository()
async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
    response = await client.get("/api/v1/profiles/me", headers={"Authorization": f"Bearer {test_jwt}"})
```

**Alternatives considered**:
- `TestClient` (sync, from Starlette): Simpler but doesn't support async properly.
- Mocking with `unittest.mock`: Harder to maintain, doesn't test DI wiring.

## R6: Agent ingestion auth pattern

**Decision**: Use a custom `X-Agent-Api-Key` header checked via a FastAPI dependency. In development mode (`ENVIRONMENT=development`), the check is skipped. The key is loaded from `AGENT_INGEST_API_KEY` env var.

**Rationale**: Agent ingestion is server-to-server, not user-facing. A simple shared secret is sufficient for Phase 1. This is separate from the Supabase JWT flow.

**Alternatives considered**:
- OAuth2 client credentials: Overkill for internal agent communication.
- Mutual TLS: Infrastructure complexity not justified for Phase 1.

## R7: Python dependency management

**Decision**: Use `requirements.txt` with pinned versions. No `pyproject.toml` for now — the project doesn't need build system features yet.

**Rationale**: Simple, universal, no build tooling overhead. Pin major+minor versions for reproducibility.

**Core dependencies**:
```
fastapi>=0.115.0,<1.0
uvicorn[standard]>=0.32.0,<1.0
pydantic>=2.9.0,<3.0
pydantic-settings>=2.6.0,<3.0
python-dotenv>=1.0.0,<2.0
supabase>=2.0.0,<3.0
PyJWT[crypto]>=2.9.0,<3.0
cryptography>=43.0.0,<44.0
httpx>=0.27.0,<1.0
pytest>=8.0.0,<9.0
pytest-asyncio>=0.24.0,<1.0
pytest-cov>=5.0.0,<6.0
```

## R8: risk_level column constraint alignment

**Decision**: The SQL schema defines `risk_level` with `CHECK (risk_level in ('low', 'medium', 'high'))`. The spec mentions `'moderate'` in the acceptance scenarios. The Pydantic schema must use an `Enum('low', 'medium', 'high')` matching the SQL constraint.

**Rationale**: The database is the source of truth for allowed values. The spec's `'moderate'` was an oversight — it should be `'medium'`.

**Action**: Use `'medium'` in test fixtures and documentation. Update spec acceptance scenarios if needed.

## R9: `exchange_name` allowed values

**Decision**: The SQL schema enforces `CHECK (exchange_name in ('binance', 'vndirect'))`. The Pydantic schema must validate against the same enum.

**Rationale**: Align with database constraint. Future exchanges require a migration to add new values.
