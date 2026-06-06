# Auth & IAM — TradingClaw Backend

## Purpose

Supabase-based authentication and authorization for all backend operations. Every request is authenticated via JWT, every data access is scoped to the owning user via RLS, and every sensitive action is audited.

## JWT Verification Flow

1. Client sends `Authorization: Bearer <jwt>` header
2. Backend verifies token using **RS256 via JWKS** (fetched from Supabase)
3. Validates: `iss` (issuer), `aud` (audience = `authenticated`), `exp` (expiry)
4. Extracts `sub` as `user_id` — this is the **only** source of user identity

> **⚠️ Never derive `user_id` from request bodies.** Always use the JWT `sub` claim.

## User ID Derivation

```python
# src/apps/dependencies/auth.py
async def get_current_user(token: str = Depends(oauth2_scheme)) -> UUID:
    payload = verify_jwt(token)  # RS256 via JWKS
    return UUID(payload["sub"])  # user_id from JWT, never from request body
```

## RLS Policy Enforcement

All user-owned tables enforce Row Level Security with:

```sql
CREATE POLICY "users_own_data" ON public.{table}
  FOR ALL USING (auth.uid() = user_id);
```

The backend uses the **service role key** for server-side operations, always filtering by the authenticated `user_id`.

## Service Role Usage

- The Supabase service role key bypasses RLS for server-side operations
- **Never exposed to frontend** — only used in backend service layer
- Admin operations require `user_profiles.role = 'admin'` check in addition to JWT auth

## Exchange Credential Encryption

- Algorithm: **AES-256-GCM via Fernet** (`CREDENTIAL_ENCRYPTION_KEY`)
- Per-user key isolation: credentials are always filtered by `user_id` before decryption
- API keys accepted as Pydantic `SecretStr`, encrypted before persistence
- Masked in all response schemas (only `key_label` and metadata visible)
- Credential metadata includes audit trail entries
- Triggered bot execution may decrypt only `binance_testnet` credentials inside
  the sandbox service boundary. Bot services never read raw credential values.

## Sandbox Execution Boundary

- Bot trigger handling delegates to `BinanceSandboxService.create_sandbox_order()`.
- The sandbox service constructs the guarded Testnet client and validates
  `BINANCE_TESTNET_BASE_URL` before outbound calls.
- `LIVE_TRADING_ENABLED=true` is not treated as permission to use live order
  paths.
- Missing credentials, provider failures, and replayed ticks are recorded as
  sandbox execution states without falling back to live trading.

## Agent Ingestion Auth

Legacy/planned agent results are ingested via a separate auth mechanism:

```
POST /api/v1/agent-results
Header: X-Agent-Api-Key: <AGENT_INGEST_API_KEY>
```

- Separate from frontend user auth
- `AGENT_INGEST_API_KEY` is required outside development environment
- In development, the key check is skipped for convenience
- Phase 3A Monitor/Tutor APIs do not use LangGraph, LLM providers, or this ingestion path

## Audit Trail

Every sensitive action writes to `audit_logs`:

```sql
INSERT INTO audit_logs (user_id, action, resource_type, resource_id, ip_address, user_agent, details)
```

Audited actions include:
- Credential create/update/delete/verify
- Admin reads of sensitive data
- Future order placement (outside Phase 3A)
- Role changes

## Related Environment Variables

| Variable | Purpose |
| --- | --- |
| `SUPABASE_URL` | Supabase project URL |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only key for backend persistence |
| `SUPABASE_JWT_AUDIENCE` | Expected JWT audience (default: `authenticated`) |
| `SUPABASE_JWT_SECRET` | Optional legacy HS256 JWT secret fallback |
| `SUPABASE_JWT_ISSUER` | Optional issuer override |
| `CREDENTIAL_ENCRYPTION_KEY` | Fernet key for exchange credential encryption |
| `AGENT_INGEST_API_KEY` | Shared secret for agent ingestion |

## Unit Test References

- `src/apps/tests/api/test_auth_routes.py`
- `src/apps/tests/core/test_encryption.py`
- `src/apps/tests/services/test_credential_service.py`
- `test_audit_logs.py` — future/planned

## Demo Procedure

1. Obtain a Supabase JWT by signing in via the Auth API
2. Call `GET /api/v1/profiles/me` with the JWT → verify 200 response
3. Call without JWT → verify 401 response
4. Call with expired JWT → verify 401 response
5. Store exchange credentials → verify encryption in DB
6. Read credentials → verify API key is masked in response
7. Check `audit_logs` → verify credential operations are logged
