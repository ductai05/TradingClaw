# Non‑Functional Requirements (NFR) — TradingClaw

Measurable quality attributes: each NFR has a target, verification method, and priority (`P0` = blocking merge, `P1`, `P2`).

Validated against: `docs/architecture/overview.md`, `docs/architecture/database-design.md`.

## 1. Scope

v1 MVP: SC‑01, SC‑02, SC‑05, SC‑06, SC‑08, SC‑10.

## 2. Performance & Latency

| ID | Requirement | Target | Verification | Priority |
| --- | --- | --- | --- | --- |
| NFR‑P‑01 | Market chart end‑to‑end latency (broker tick → rendered candle) | p50 ≤ 500 ms, p95 ≤ 1 s | Synthetic prober + Lighthouse perf trace | P0 |
| NFR‑P‑02 | RiskGuard alert delivery (trigger → in‑app + Telegram notification) | p95 ≤ 2 s | Locust scenario, OTel trace | P0 |
| NFR‑P‑03 | REST API p95 for `GET /api/v1/signals/{symbol}` | ≤ 300 ms (warm cache) / ≤ 1.5 s (cold) | k6 load test, 50 RPS | P0 |
| NFR‑P‑04 | WebSocket fan‑out per symbol | 200 concurrent subscribers, no message loss over 10 min | k6 ws load test | P1 |
| NFR‑P‑05 | LLM call p95 latency through `AgentOrchestrator` (Groq primary) | ≤ 2 s for ≤ 1 k tokens; fallback chain capped at ≤ 6 s total wall‑time | Prober + OTel span | P0 |
| NFR‑P‑06 | Backend cold start (Render service spin up) | ≤ 8 s | CI deploy smoke test | P1 |

## 3. Scalability & Capacity

| ID | Requirement | Target | Verification | Priority |
| --- | --- | --- | --- | --- |
| NFR‑S‑01 | Concurrent active users (web app) | 500 | Load test plus DB connection pool sizing | P0 |
| NFR‑S‑02 | Concurrent active smart orders being tracked | 5 000 | Soak test of `SmartOrderEngine` | P1 |
| NFR‑S‑03 | News ingestion throughput | 200 articles / hour at p95 | Cron job metrics | P1 |
| NFR‑S‑04 | OHLCV history retention | 2 years of 1‑minute candles per supported symbol | Storage budget review | P1 |
| NFR‑S‑05 | LLM cost ceiling | ≤ USD 200 / month at MVP load (cache hit ratio ≥ 40 %) | Monthly cost report from `api_usage_logs` | P0 |

## 4. Availability & Reliability

| ID | Requirement | Target | Verification | Priority |
| --- | --- | --- | --- | --- |
| NFR‑A‑01 | Backend monthly uptime | ≥ 99.0 % | Render status + Pingdom monitor | P0 |
| NFR‑A‑02 | Database (Supabase) RPO / RTO | RPO ≤ 15 min, RTO ≤ 4 h | Supabase PITR config review | P0 |
| NFR‑A‑03 | Graceful degradation when primary LLM (Groq) fails | Fall back through chain; user‑visible features stay available with explicit "AI degraded" banner | Chaos test: kill Groq | P0 |
| NFR‑A‑04 | Exchange API failure handling | 3 retries with exponential backoff, then escalation alert | Integration test with mocked 5xx | P0 |
| NFR‑A‑05 | WebSocket reconnect | Auto‑reconnect within 5 s; polling fallback within 30 s | Synthetic disconnect test | P1 |

## 5. Security

| ID | Requirement | Target | Verification | Priority |
| --- | --- | --- | --- | --- |
| NFR‑SEC‑01 | All data in transit | TLS 1.2+ end‑to‑end | SSL Labs scan ≥ A | P0 |
| NFR‑SEC‑02 | Exchange API keys at rest | AES‑256‑GCM via Fernet, per‑user key isolation | Code review + crypto audit | P0 |
| NFR‑SEC‑03 | Withdrawal capability check on key onboarding | Reject any key reporting `has_withdrawal = true` | Unit test on `ExchangeOnboardingService` | P0 |
| NFR‑SEC‑04 | Authentication | Supabase JWT (RS256 via JWKS), iss + aud + exp verified server‑side | Pen test with crafted tokens | P0 |
| NFR‑SEC‑05 | Authorization | Row‑Level Security on every user‑owned table; service role used only server‑side | DB migration review + automated RLS test | P0 |
| NFR‑SEC‑06 | Audit trail | Every sensitive action (key add/delete/rotate, risk unlock, live order) writes to `audit_logs` with `user_id`, `ip`, `action`, `details` | RLS denial test for tampering | P0 |
| NFR‑SEC‑07 | Secret management | No secrets in repo; runtime via env vars; key rotation supported | `gitleaks` scan in CI | P0 |
| NFR‑SEC‑08 | Rate limiting | 60 req/min per IP for anonymous, 600 req/min per user for authenticated | `slowapi` middleware + integration test | P1 |
| NFR‑SEC‑09 | OWASP Top 10 baseline | No high/critical findings on automated scan | OWASP ZAP nightly run | P0 |
| NFR‑SEC‑10 | LLM prompt injection defense | Strip system‑prompt overrides, sanitize tool outputs, length‑cap user text | Adversarial prompt suite | P1 |

## 6. Privacy & Compliance

| ID | Requirement | Target | Verification | Priority |
| --- | --- | --- | --- | --- |
| NFR‑PR‑01 | PII storage | Minimum necessary (email, optional display name) | Data inventory review | P0 |
| NFR‑PR‑02 | Right to deletion | User can request account + data deletion; cascade via FK `on delete cascade` | E2E delete test | P1 |
| NFR‑PR‑03 | API key never leaves backend in cleartext | Masked in responses, never logged | Log scrub test | P0 |
| NFR‑PR‑04 | LLM call payload retention | Inputs/outputs not stored verbatim by default; only `query_hash` + cost metadata in `api_usage_logs` | Code review | P0 |

## 7. Maintainability

| ID | Requirement | Target | Verification | Priority |
| --- | --- | --- | --- | --- |
| NFR‑M‑01 | Backend test coverage | ≥ 80 % statements on `app/services/*` and `app/api/routes/*` | `pytest --cov` in CI gate | P0 |
| NFR‑M‑02 | Frontend type coverage | `tsc --noEmit` passes, no `any` in `src/lib/api/*` | CI gate | P0 |
| NFR‑M‑03 | OpenAPI source of truth | Backend `/openapi.json` matches `docs/api/openapi.yaml` | Schema diff in CI | P0 |
| NFR‑M‑04 | Migration policy | Forward‑only SQL migrations in `backend/migrations/`; no rewrites once merged | Migration test against fresh DB | P0 |
| NFR‑M‑05 | Code style | `ruff` + `black` (Python), `eslint` + `prettier` (TS), pre‑commit hooks | CI gate | P1 |

## 8. Observability

| ID | Requirement | Target | Verification | Priority |
| --- | --- | --- | --- | --- |
| NFR‑O‑01 | Structured logs | JSON logs with `request_id`, `user_id`, `agent_name`, level | Log sample review | P0 |
| NFR‑O‑02 | Tracing | OpenTelemetry spans on every external call (exchange, LLM, Supabase) | Trace inspection in Grafana | P1 |
| NFR‑O‑03 | Metrics | Prometheus‑compatible counters/histograms for HTTP, WS, smart‑order ticks, fallback events | Grafana dashboard | P1 |
| NFR‑O‑04 | Error tracking | Sentry capturing unhandled exceptions on backend and frontend | Synthetic 500 test | P1 |
| NFR‑O‑05 | SLO dashboard | Live dashboard for the 4 P0 latency SLOs above | Manual review | P1 |

## 9. Usability & Accessibility

| ID | Requirement | Target | Verification | Priority |
| --- | --- | --- | --- | --- |
| NFR‑U‑01 | First contentful paint on Dashboard | ≤ 1.5 s on 4G | Lighthouse | P1 |
| NFR‑U‑02 | Largest contentful paint | ≤ 2.5 s | Lighthouse | P1 |
| NFR‑U‑03 | Keyboard navigation | All primary actions reachable via Tab | Manual + axe-core | P1 |
| NFR‑U‑04 | WCAG 2.1 | Level AA on text contrast, focus states, alt text | axe-core, manual review | P1 |
| NFR‑U‑05 | i18n | Vietnamese (default) and English | Language switch test | P1 |
| NFR‑U‑06 | Dark mode | Supported, persisted per user | Manual review | P2 |

## 10. Portability & Deployment

| ID | Requirement | Target | Verification | Priority |
| --- | --- | --- | --- | --- |
| NFR‑DEP‑01 | Backend runs on Linux container, Python 3.12 | Single `Dockerfile`, deployable to Render | CI build | P0 |
| NFR‑DEP‑02 | Frontend builds to static assets, deployable to Vercel/Netlify/Cloudflare Pages | `npm run build` succeeds in CI | CI gate | P0 |
| NFR‑DEP‑03 | Environment parity | Same image promoted across `dev → staging → prod`, only env vars differ | Deploy log review | P0 |
| NFR‑DEP‑04 | Zero‑downtime deploys | Rolling deploy with health‑check gate | Render config review | P1 |

## 11. Trading‑specific safety

| ID | Requirement | Target | Verification | Priority |
| --- | --- | --- | --- | --- |
| NFR‑T‑01 | Live trading disabled by default | `LIVE_TRADING_ENABLED=false` in all envs except production with explicit flip | Config audit | P0 |
| NFR‑T‑02 | Withdrawal action | Never available; controller rejects unconditionally | Unit test | P0 |
| NFR‑T‑03 | Idempotency on order placement | `(user_id, idempotency_key)` unique constraint, retried calls return same order | Integration test | P0 |
| NFR‑T‑04 | Position close ordering | Cancel pending → close positions, both within RiskGuard deadline | E2E test | P0 |
| NFR‑T‑05 | Paper trading parity | Paper engine uses same `IExchangeConnector` interface, distinct `mode='paper'` rows | Unit test | P1 |

## 12. Cross‑cutting acceptance for v1 release

A scenario is *Ready For Release* when **all P0 NFRs** pass and at least 80% of the relevant subsystem's **P1** NFRs pass. Definition of Done for each user story:

1. Test the happy path plus at least one NFR-linked failure path.
2. Add telemetry, including logs and metrics, for each new endpoint/task.
3. Update `docs/api/openapi.yaml` and `docs/architecture/database-design.md` if schema/API changes.
4. Add a new migration in `backend/migrations/`; do not rewrite a merged migration.
