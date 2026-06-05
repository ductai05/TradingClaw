# Implementation Plan: Backend Documentation Migration

**Branch**: `feat/backend` | **Date**: 2026-05-23 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/002-backend-docs-migration/spec.md`

## Summary

Safely migrate the existing backend documentation from its current locations across `docs/api/`, `docs/architecture/`, and `docs/README.md` into a new `docs/backend/` structure aligned with the `src/apps` backend architecture. Old docs are archived to `docs/backend-legacy/` — nothing is deleted. Reusable content (env vars, database schema, auth flow, API contracts, LLM chain, DTOs, ML models) is preserved with updated path references. New documentation is created for features not previously documented (agents, connectors, WebSocket, bot engine, order execution).

## Technical Context

**Language/Version**: Markdown documentation (no application code changes)

**Primary Dependencies**: Existing documentation files in `docs/`, `src/db/` for migration file verification

**Storage**: Git-tracked markdown files

**Testing**: Manual verification via grep searches and directory listing; checklist-based acceptance

**Target Platform**: Developer documentation (markdown, rendered by GitHub / IDE previews)

**Project Type**: Documentation migration (file operations only — copy, create, update references)

**Performance Goals**: N/A (documentation, not runtime)

**Constraints**:
- No files deleted — archive to `docs/backend-legacy/` instead
- No code changes — documentation only
- All path references updated from `backend/` → `src/apps/` and `backend/migrations/` → `src/db/`
- No hardcoded secrets in any documentation
- `LIVE_TRADING_ENABLED=false` documented as default everywhere it's referenced
- Every backend feature documented with: purpose, config, unit test refs, demo procedure

**Scale/Scope**: 8 files to archive, 7 files to migrate/rewrite, 12 new files to create, 2 shared docs to update cross-references

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

The project constitution (`.specify/memory/constitution.md`) is a template that has not been filled with project-specific principles. No gates are defined. This documentation migration is a non-code change — it adds, copies, and rewrites markdown files only. No architecture, library, or testing principles are violated.

**Pre-Phase 0 check**: ✅ PASS (no gates defined)
**Post-Phase 1 check**: ✅ PASS (documentation-only change, no code impact)

## Project Structure

### Documentation (this feature)

```text
specs/002-backend-docs-migration/
├── spec.md              # Feature specification (completed)
├── plan.md              # This file
├── research.md          # Phase 0 output
├── data-model.md        # Phase 1 output (file inventory model)
├── quickstart.md        # Phase 1 output (migration execution guide)
└── tasks.md             # Phase 2 output (/speckit-tasks command)
```

### Source Documentation (repository)

```text
docs/
├── README.md                    # SHARED — update cross-references (Phase 4)
├── nfr.md                       # SHARED — keep in place, no changes
├── api/
│   ├── backend-endpoints.md     # MIGRATE → docs/backend/api/endpoints.md
│   ├── data-contracts.md        # MIGRATE → docs/backend/api/data-contracts.md
│   └── llm-providers.md         # MIGRATE → docs/backend/api/llm-providers.md
├── architecture/
│   ├── overview.md              # MIGRATE → docs/backend/architecture/overview.md
│   ├── database-design.md       # MIGRATE → docs/backend/architecture/database-design.md
│   └── ml-models.md             # MIGRATE → docs/backend/architecture/ml-models.md
├── design/
│   ├── scenarios.md             # SHARED — keep in place, no changes
│   └── wireframes.md            # SHARED — keep in place, no changes
├── specs/
│   ├── README.md                # SHARED — keep in place
│   └── 001-update-documentation/
│       └── spec.md              # ARCHIVE → docs/backend-legacy/specs/
└── testing/
    └── .gitkeep                 # KEEP — no changes

src/db/
├── 001_backend_tables.sql       # Confirmed: migrations live here, not backend/migrations/
└── 002_v1_schema.sql

src/apps/                         # Empty — new backend will be implemented here
```

### Target Documentation (to be created)

```text
docs/backend-legacy/              # ARCHIVE: unmodified copies of old backend docs
├── README.md                     # NEW: archive notice
├── api/
│   ├── backend-endpoints.md      # COPY from docs/api/
│   ├── data-contracts.md         # COPY from docs/api/
│   └── llm-providers.md          # COPY from docs/api/
├── architecture/
│   ├── overview.md               # COPY from docs/architecture/
│   ├── database-design.md        # COPY from docs/architecture/
│   └── ml-models.md              # COPY from docs/architecture/
└── specs/
    └── 001-update-documentation/
        └── spec.md               # COPY from docs/specs/001-update-documentation/

docs/backend/                     # NEW: active backend documentation
├── README.md                     # NEW: backend docs index + reading order
├── getting-started.md            # NEW: local dev setup, env vars, running backend
├── architecture/
│   ├── overview.md               # REWRITE from docs/architecture/overview.md
│   ├── database-design.md        # REWRITE from docs/architecture/database-design.md
│   └── ml-models.md              # REWRITE from docs/architecture/ml-models.md
├── api/
│   ├── endpoints.md              # REWRITE from docs/api/backend-endpoints.md
│   ├── data-contracts.md         # REWRITE from docs/api/data-contracts.md
│   ├── llm-providers.md          # REWRITE from docs/api/llm-providers.md
│   └── websocket.md              # NEW
├── services/
│   ├── auth-iam.md               # NEW (extracted from security decisions)
│   ├── bot-engine.md             # NEW
│   ├── order-execution.md        # NEW
│   ├── connectors.md             # NEW
│   └── agents/
│       ├── overview.md           # NEW
│       ├── monitor-agent.md      # NEW
│       ├── tutor-agent.md        # NEW
│       └── insight-agent.md      # NEW
├── deployment/
│   ├── environment-variables.md  # NEW (consolidated from multiple old docs)
│   └── deployment-guide.md       # NEW
├── testing/
│   ├── testing-strategy.md       # NEW
│   └── demo-guide.md             # NEW
└── migration-log.md              # NEW: migration audit trail
```

**Structure Decision**: Documentation-only feature. No `src/` code changes. The two target directories are `docs/backend-legacy/` (archive) and `docs/backend/` (new active docs). Shared docs in `docs/` root and `docs/design/` stay in place with updated cross-references.

---

## Phase 0: Research

### Research Findings

All unknowns from the technical context have been resolved through direct inspection of the repository:

| Unknown | Resolution | Evidence |
| --- | --- | --- |
| Where do migrations live? | `src/db/` (not `backend/migrations/`) | `src/db/001_backend_tables.sql` and `002_v1_schema.sql` confirmed |
| Is `src/apps/` empty? | Yes — the new backend has not been implemented yet | `list_dir` shows empty directory |
| What frontend framework? | Vite + React (NOT Next.js) | `docs/architecture/overview.md` Section 2.1 confirms "Vite + React 19 + TypeScript"; the "Next.js" reference in Section 3 is a typo |
| Does `class-diagram.md` exist? | No — broken reference in `data-contracts.md` | `docs/architecture/` contains only `overview.md`, `database-design.md`, `ml-models.md` |
| Is the constitution filled in? | No — it's a template with placeholder text | `.specify/memory/constitution.md` has `[PRINCIPLE_1_NAME]` placeholders |
| Does `docs/testing/` have content? | No — only `.gitkeep` | Empty directory with placeholder |

### Path Mapping (old → new)

This is the canonical reference for every path rewrite during migration:

| Old Path Pattern | New Path Pattern | Notes |
| --- | --- | --- |
| `backend/app/` | `src/apps/` | Main backend code root |
| `backend/app/main.py` | `src/apps/main.py` | FastAPI app factory |
| `backend/app/core/` | `src/apps/core/` | Settings, encryption, LLM |
| `backend/app/core/llm/` | `src/apps/core/llm/` | LLM provider implementations |
| `backend/app/core/llm/prompts/` | `src/apps/core/llm/prompts/` | Jinja prompt templates |
| `backend/app/dependencies/` | `src/apps/dependencies/` | Auth, service wiring |
| `backend/app/api/routes/` | `src/apps/api/routes/` | HTTP route handlers |
| `backend/app/schemas/` | `src/apps/schemas/` | Pydantic models |
| `backend/app/services/` | `src/apps/services/` | Business logic |
| `backend/app/repositories/` | `src/apps/repositories/` | Supabase access |
| `backend/app/external/` | `src/apps/external/` | Exchange connectors |
| `backend/migrations/` | `src/db/` | SQL migrations (confirmed) |
| `backend/tests/` | `src/apps/tests/` | Unit/integration tests |
| `backend/.env.example` | `.env.example` (project root) | Env template |
| `backend/` (top-level ref) | `src/apps/` | General backend reference |

### Outdated References to Remove

Items from spec Section 5 that must NOT appear in new docs:

1. ~~`backend/app/`~~ → All instances replaced with `src/apps/`
2. ~~`backend/migrations/`~~ → Replaced with `src/db/`
3. ~~`backend/tests/`~~ → Replaced with `src/apps/tests/`
4. ~~"Next.js"~~ → Replaced with "Vite + React"
5. ~~`backend/.env.example`~~ → Replaced with `.env.example` (project root)
6. ~~`agent_results` as primary~~ → Mark as legacy; use typed agent output tables
7. ~~`class-diagram.md` reference~~ → Remove broken link
8. ~~PA2 SAD Component Mapping~~ → Archive only, do not migrate

---

## Phase 1: File Operations Plan

This section defines the **exact operations** for each file in the migration. Operations are grouped by phase and ordered by dependency.

### Phase 1-A: Create Archive (`docs/backend-legacy/`)

**Purpose**: Preserve unmodified originals before any content is changed.

#### [NEW] `docs/backend-legacy/README.md`

```markdown
# Backend Documentation Archive

> **⚠️ ARCHIVED**: This directory contains the original backend documentation
> from before the `src/apps` migration (archived 2026-05-23).
>
> **Active documentation**: [`docs/backend/`](../backend/README.md)
>
> Do not edit files in this directory. They are preserved for historical reference.
```

#### [COPY] Archive operations

| Source | Destination | Modification |
| --- | --- | --- |
| `docs/api/backend-endpoints.md` | `docs/backend-legacy/api/backend-endpoints.md` | Add archive header comment as first line |
| `docs/api/data-contracts.md` | `docs/backend-legacy/api/data-contracts.md` | Add archive header comment |
| `docs/api/llm-providers.md` | `docs/backend-legacy/api/llm-providers.md` | Add archive header comment |
| `docs/architecture/overview.md` | `docs/backend-legacy/architecture/overview.md` | Add archive header comment |
| `docs/architecture/database-design.md` | `docs/backend-legacy/architecture/database-design.md` | Add archive header comment |
| `docs/architecture/ml-models.md` | `docs/backend-legacy/architecture/ml-models.md` | Add archive header comment |
| `docs/specs/001-update-documentation/spec.md` | `docs/backend-legacy/specs/001-update-documentation/spec.md` | Add archive header comment |

**Archive header format** (prepended to each copied file):

```
<!-- ARCHIVED: 2026-05-23. Active documentation at docs/backend/. Do not edit this file. -->

```

### Phase 1-B: Create New Backend Docs Structure (`docs/backend/`)

Each file below is listed with its content source and the transformations applied.

---

#### [NEW] `docs/backend/README.md`

**Content**: New file. Backend documentation index with reading order, feature-to-doc mapping, and links to all sub-docs.

**Sections**:
1. Purpose and scope
2. Reading order for new developers
3. Feature-to-documentation map (table linking each backend feature to its doc file)
4. Architecture overview link
5. API reference links
6. Service documentation links
7. Deployment and configuration links
8. Testing and demo links

---

#### [NEW] `docs/backend/getting-started.md`

**Content**: New file. Local development setup for the `src/apps` backend.

**Sections**:
1. Prerequisites (Python 3.12, Supabase CLI, etc.)
2. Clone and install
3. Environment variables setup (link to `deployment/environment-variables.md`)
4. Running the backend locally
5. Running tests
6. Connecting to Supabase (local vs. cloud)

---

#### [REWRITE] `docs/backend/architecture/overview.md`

**Source**: `docs/architecture/overview.md`

**Transformations**:
1. **KEEP**: Sections 1 (Architecture Overview), 2 (System Components), 4 (Architectural Highlights) — content is architecturally valid
2. **FIX**: Section 3.2 — replace "Next.js" with "Vite + React 19 + TypeScript"
3. **UPDATE**: Add note that backend code lives under `src/apps/`, not `backend/app/`
4. **UPDATE**: Section 2.4 — clarify that database is accessed via Supabase client, migrations live at `src/db/`
5. **ADD**: "Source: migrated from `docs/architecture/overview.md` on 2026-05-23" attribution

---

#### [REWRITE] `docs/backend/architecture/database-design.md`

**Source**: `docs/architecture/database-design.md`

**Transformations**:
1. **KEEP**: All of Sections 1-7 (physical schema, design decisions, RLS, migration policy, ERD naming, performance, testing) — this is the most valuable backend doc
2. **REPLACE**: All `backend/migrations/` → `src/db/`
3. **REPLACE**: All `backend/app/schemas/` → `src/apps/schemas/`
4. **REPLACE**: All `backend/tests/` → `src/apps/tests/`
5. **ADD**: Source attribution

---

#### [REWRITE] `docs/backend/architecture/ml-models.md`

**Source**: `docs/architecture/ml-models.md`

**Transformations**:
1. **KEEP**: Entire document — no path references to update
2. **ADD**: Note mapping agent locations to `src/apps/` service paths (e.g., `TradingClaw-Insight` → `src/apps/services/insight/`)
3. **ADD**: Source attribution

---

#### [REWRITE] `docs/backend/api/endpoints.md`

**Source**: `docs/api/backend-endpoints.md`

**Transformations**:
1. **KEEP**: API Endpoints table (30+ endpoints), Database Tables section, Environment Variables section, Security Decisions section
2. **REPLACE**: Folder Structure section — update all paths from `app/` to `src/apps/`
3. **REMOVE**: "PA2 SAD Component Mapping" section (archive only)
4. **REPLACE**: `backend/migrations/` → `src/db/`
5. **FIX**: Mark `agent_results` table as legacy in the Database Tables section
6. **ADD**: Source attribution

---

#### [REWRITE] `docs/backend/api/data-contracts.md`

**Source**: `docs/api/data-contracts.md`

**Transformations**:
1. **KEEP**: All DTO/enum definitions — the canonical type contracts
2. **REMOVE**: Reference to non-existent `class-diagram.md` in header note
3. **UPDATE**: Header to reference `docs/backend/architecture/database-design.md` instead
4. **ADD**: Source attribution

---

#### [REWRITE] `docs/backend/api/llm-providers.md`

**Source**: `docs/api/llm-providers.md`

**Transformations**:
1. **KEEP**: All sections (provider chain, budgets, interface, config, routing, cache, quota, error contract, testing)
2. **REPLACE**: `backend/app/core/llm/interface.py` → `src/apps/core/llm/interface.py`
3. **REPLACE**: `backend/app/core/llm/rule_based.py` → `src/apps/core/llm/rule_based.py`
4. **REPLACE**: `backend/app/core/llm/prompts/` → `src/apps/core/llm/prompts/`
5. **REPLACE**: `backend/migrations/002_v1_schema.sql` → `src/db/002_v1_schema.sql`
6. **REPLACE**: `backend/.env.example` → `.env.example`
7. **ADD**: Source attribution

---

#### [NEW] `docs/backend/api/websocket.md`

**Content**: New file. WebSocket streaming protocol documentation.

**Sections**:
1. Purpose (real-time market data streaming)
2. Connection lifecycle (`WS /ws/market/{symbol}`)
3. Message format (normalized ticker/kline payloads)
4. Reconnection behavior (auto-reconnect within 5s, polling fallback within 30s)
5. Error handling and provider failure fallback
6. Configuration (reference existing NFR-P-04, NFR-A-05)
7. Unit test references
8. Demo procedure

**Source material**: Extracted from `backend-endpoints.md` WebSocket entry, `scenarios.md` SC-05 edge cases, `nfr.md` NFR-P-04/NFR-A-05.

---

#### [NEW] `docs/backend/services/auth-iam.md`

**Content**: New file. Supabase Auth/IAM integration guide.

**Sections**:
1. Purpose (authentication and authorization)
2. JWT verification flow (RS256 via JWKS, iss + aud + exp)
3. User ID derivation from JWT (never from request bodies)
4. RLS policy enforcement strategy
5. Service role usage (server-side only, never exposed to frontend)
6. Exchange credential encryption (AES-256-GCM via Fernet, per-user key isolation)
7. Agent ingestion auth (`X-Agent-Api-Key`)
8. Audit trail requirements (every sensitive action → `audit_logs`)
9. Related environment variables
10. Unit test references
11. Demo procedure

**Source material**: Extracted from `backend-endpoints.md` Security Decisions section, `nfr.md` NFR-SEC-01 through NFR-SEC-10, `database-design.md` Section 3.

---

#### [NEW] `docs/backend/services/bot-engine.md`

**Content**: New file. Bot Engine (SmartOrderEngine) documentation.

**Sections**:
1. Purpose (automated trailing stop, OCO, price alert execution)
2. Smart order types and lifecycle (PENDING → ACTIVE → FILLED/CANCELLED)
3. Peak price tracking (stateful, persisted to DB, survives restarts)
4. WebSocket tick processing loop
5. OCO linked order management
6. Slippage tracking (`actual_fill_price` vs `expected_price`)
7. Configuration
8. Unit test references
9. Demo procedure (paper mode)

**Source material**: `scenarios.md` SC-05, `database-design.md` Section 2.4, `backend-endpoints.md` smart_orders endpoints.

---

#### [NEW] `docs/backend/services/order-execution.md`

**Content**: New file. Dry-run-first Order Execution Engine.

**Sections**:
1. Purpose (guarded order execution with safety-first defaults)
2. **⚠️ LIVE TRADING IS DISABLED BY DEFAULT** (`LIVE_TRADING_ENABLED=false`)
3. Guard chain for live execution:
   - `LIVE_TRADING_ENABLED=true` in environment
   - Explicit user confirmation
   - Unlocked user state (`trading_locked=false`)
   - Verified trade-capable credentials (no withdrawal permission)
   - Sufficient balance
   - Met trigger condition
   - Unique idempotency key `(user_id, idempotency_key)`
4. Paper/testnet mode behavior
5. Withdrawal rejection (unconditional, never supported)
6. Idempotency contract
7. Related NFRs: NFR-T-01 through NFR-T-05
8. Unit test references
9. Demo procedure (paper mode only)

**Source material**: `backend-endpoints.md` orders table, `nfr.md` Section 11, `scenarios.md` SC-05.

---

#### [NEW] `docs/backend/services/connectors.md`

**Content**: New file. Binance/VNDirect connector documentation.

**Sections**:
1. Purpose (normalized exchange API access)
2. `IExchangeClient` protocol interface
3. Binance connector (static assets, ticker, OHLCV, account balance)
4. VNDirect connector (static assets, ticker)
5. Normalization layer (different exchanges → common `MarketDataService` output)
6. Retry and failure handling (3 retries, exponential backoff)
7. Related NFRs: NFR-A-04
8. Configuration (`BINANCE_BASE_URL`, `VNDIRECT_BASE_URL`)
9. Unit test references
10. Demo procedure

**Source material**: `backend-endpoints.md` external section, `scenarios.md` SC-06/SC-08, `nfr.md` NFR-A-04.

---

#### [NEW] `docs/backend/services/agents/overview.md`

**Content**: New file. LangGraph agent communication architecture.

**Sections**:
1. Purpose (AI agent orchestration via LangGraph)
2. Agent types: Insight, Monitor, Tutor
3. Agent ↔ Backend communication flow
4. `AgentOrchestrator` role (state management, fault handling, fallback)
5. Agent output persistence (typed agent output tables, not legacy `agent_results`)
6. Cost governance integration (every agent call → `api_usage_logs`)
7. Configuration
8. Unit test references
9. Demo procedure

**Source material**: `architecture/overview.md` Section 2.3, `llm-providers.md` Section 5, `scenarios.md` SC-09.

---

#### [NEW] `docs/backend/services/agents/insight-agent.md`

**Content**: New file. Insight Agent (XAI Signal Flow).

**Sections**:
1. Purpose (SC-01: transparent AI signals with explainability)
2. Pipeline: Kronos forecast → SHAP/LIME → LLM synthesis → signal + explanation storage
3. Data flow: `signals` + `signal_explanations` tables
4. LLM prompt routing (primary: Groq, max 384 output tokens, structured JSON)
5. Degradation behavior (SHAP-only when LLM times out)
6. Conflict handling (bullish/bearish signals presented transparently)
7. Unit test references
8. Demo procedure

**Source material**: `scenarios.md` SC-01, `llm-providers.md` Section 5 insight row, `ml-models.md` Kronos/FinBERT sections.

---

#### [NEW] `docs/backend/services/agents/monitor-agent.md`

**Content**: New file. Monitor Agent documentation.

**Sections**:
1. Purpose (SC-02: news aggregation, sentiment monitoring, anomaly detection)
2. Crawl pipeline (100 articles/24h, dedup, fact scoring, sentiment scoring)
3. Alert triggers (sentiment spike > ±0.8)
4. Rule-based-first approach (LLM only when rule-based emits "needs_llm")
5. Isolation Forest integration (anomaly detection on tick stream)
6. Data flow: `news_articles`, `market_sentiment` tables
7. Unit test references
8. Demo procedure

**Source material**: `scenarios.md` SC-02, `llm-providers.md` Section 5 monitor/news rows, `ml-models.md` FinBERT/Isolation Forest.

---

#### [NEW] `docs/backend/services/agents/tutor-agent.md`

**Content**: New file. Tutor Agent documentation.

**Sections**:
1. Purpose (SC-07: behavioral coaching, FOMO/revenge detection)
2. Periodic analysis (7-day behavior pattern scan)
3. Real-time intervention (3 consecutive losses → warning)
4. LLM prompt routing (primary: Groq, max 512 tokens)
5. Privacy: prompts include only user's own data, no cross-user leakage
6. Data flow: `trade_journals`, `user_psychology_logs`, `tutor_reports` (v2 tables)
7. Unit test references
8. Demo procedure

**Source material**: `scenarios.md` SC-07, `llm-providers.md` Section 5 tutor row, `data-contracts.md` Psychology & Tutor section.

---

#### [NEW] `docs/backend/deployment/environment-variables.md`

**Content**: New file. Consolidated environment variable reference.

**Source**: Merged from `backend-endpoints.md` Section "Environment Variables" and `llm-providers.md` Section 9.

**Sections**:
1. Application configuration (`APP_NAME`, `ENVIRONMENT`, `API_PREFIX`, `CORS_ORIGINS`)
2. Trading safety (`LIVE_TRADING_ENABLED=false` — default, critical)
3. Supabase (`SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_JWT_AUDIENCE`, `SUPABASE_JWT_SECRET`, `SUPABASE_JWT_ISSUER`)
4. Security (`CREDENTIAL_ENCRYPTION_KEY`, `AGENT_INGEST_API_KEY`)
5. Exchange connectors (`BINANCE_BASE_URL`, `VNDIRECT_BASE_URL`)
6. LLM providers (`GROQ_API_KEY`, `OPENROUTER_API_KEY`, `GEMINI_API_KEY`, `OPENAI_API_KEY`)
7. LLM configuration (`LLM_DEFAULT_PROVIDER`, `LLM_TOTAL_TIMEOUT_S`, `LLM_MONTHLY_BUDGET_USD`, `MONTHLY_LLM_BUDGET_USD`)

**Rule**: Every variable documented as `VARIABLE_NAME=<description>` — never with actual values.

---

#### [NEW] `docs/backend/deployment/deployment-guide.md`

**Content**: New file. Deployment configuration and CI/CD.

**Sections**:
1. Docker setup (Python 3.12 container)
2. Render deployment configuration
3. Environment parity (`dev → staging → prod`, only env vars differ)
4. Health check endpoint (`GET /health`)
5. Zero-downtime deploy strategy
6. Related NFRs: NFR-DEP-01 through NFR-DEP-04

---

#### [NEW] `docs/backend/testing/testing-strategy.md`

**Content**: New file. Backend testing approach.

**Sections**:
1. Test pyramid (unit → integration → contract → chaos → cost)
2. Coverage requirements (≥ 80% on `services/` and `api/routes/`, NFR-M-01)
3. Test organization (`src/apps/tests/`)
4. Fixture patterns (fake repositories, fake exchange clients)
5. Migration testing (`test_migrations.py`)
6. LLM testing (VCR cassettes, chaos testing)

**Source material**: `nfr.md` NFR-M-01, `database-design.md` Section 7, `llm-providers.md` Section 10.

---

#### [NEW] `docs/backend/testing/demo-guide.md`

**Content**: New file. How to demo each backend feature.

**Sections**:
1. Demo prerequisites (local setup, test data)
2. Per-feature demo scripts:
   - Auth flow demo (Supabase JWT)
   - Exchange onboarding demo (credential save/verify)
   - Market data demo (ticker, OHLCV, WebSocket)
   - Signal generation demo (insight agent → signal + explanation)
   - Smart order demo (trailing stop in paper mode)
   - Order execution demo (paper mode, showing disabled live trading)
   - LLM fallback demo (simulated Groq failure → OpenRouter)
   - Cost governance demo (usage summary, quota warnings)

---

#### [NEW] `docs/backend/migration-log.md`

**Content**: New file. Tracks every file migrated.

**Format**:

```markdown
# Backend Documentation Migration Log

| Date | Source | Destination | Action | Transformations |
| --- | --- | --- | --- | --- |
| 2026-05-23 | docs/api/backend-endpoints.md | docs/backend/api/endpoints.md | REWRITE | Path refs updated; PA2 section removed |
| ... | ... | ... | ... | ... |
```

---

### Phase 1-C: Update Shared Documents

#### [MODIFY] `docs/README.md`

**Transformations**:
1. Section 3.1 "Backend (FastAPI)": Update folder structure from `backend/app/` to `src/apps/`
2. Section 3.1 checklist: Update `backend/tests/` to `src/apps/tests/`, `backend/migrations/` to `src/db/`
3. Section "Repository Links" table: Update `backend/` → `src/apps/`, `backend/migrations/` → `src/db/`
4. Step 4 "Before Opening a PR": Update `backend/migrations/` → `src/db/`, `backend/tests/` → `src/apps/tests/`
5. Step 2 matrix: Update `backend/app/schemas/` → `src/apps/schemas/`
6. Add a new row in the File Index linking to `docs/backend/README.md` as the backend documentation hub
7. Section "docs/ Folder Structure": Add `backend/` and `backend-legacy/` entries

#### [KEEP] `docs/nfr.md`

No changes. Cross-cutting, technology-agnostic.

#### [KEEP] `docs/design/scenarios.md`

No changes. Business-level acceptance scenarios.

#### [KEEP] `docs/design/wireframes.md`

No changes. Frontend-focused.

#### [KEEP] `docs/specs/README.md`

No changes (unless this spec gets added to the index, which is a separate concern).

---

## Phase 2: Verification Plan

### Automated Checks

1. **No old paths in new docs**:
   ```bash
   grep -r "backend/app/" docs/backend/ && echo "FAIL" || echo "PASS"
   grep -r "backend/migrations/" docs/backend/ && echo "FAIL" || echo "PASS"
   grep -r "backend/tests/" docs/backend/ && echo "FAIL" || echo "PASS"
   ```

2. **No Next.js references**:
   ```bash
   grep -ri "next.js\|next\.js\|nextjs" docs/backend/ && echo "FAIL" || echo "PASS"
   ```

3. **No hardcoded secrets**:
   ```bash
   grep -rP "(API_KEY|SECRET|PASSWORD)\s*=" docs/backend/ | grep -v "<" && echo "FAIL" || echo "PASS"
   ```

4. **Live trading default documented**:
   ```bash
   grep -r "LIVE_TRADING_ENABLED=false" docs/backend/ && echo "PASS" || echo "FAIL"
   ```

5. **Archive headers present**:
   ```bash
   for f in $(find docs/backend-legacy -name "*.md" ! -name "README.md"); do
     head -1 "$f" | grep -q "ARCHIVED" && echo "PASS: $f" || echo "FAIL: $f"
   done
   ```

6. **All planned files exist**:
   ```bash
   # Check each file from the target structure exists
   ls docs/backend/README.md docs/backend/getting-started.md \
      docs/backend/architecture/overview.md docs/backend/architecture/database-design.md \
      docs/backend/architecture/ml-models.md docs/backend/api/endpoints.md \
      docs/backend/api/data-contracts.md docs/backend/api/llm-providers.md \
      docs/backend/api/websocket.md docs/backend/services/auth-iam.md \
      docs/backend/services/bot-engine.md docs/backend/services/order-execution.md \
      docs/backend/services/connectors.md docs/backend/services/agents/overview.md \
      docs/backend/services/agents/insight-agent.md docs/backend/services/agents/monitor-agent.md \
      docs/backend/services/agents/tutor-agent.md docs/backend/deployment/environment-variables.md \
      docs/backend/deployment/deployment-guide.md docs/backend/testing/testing-strategy.md \
      docs/backend/testing/demo-guide.md docs/backend/migration-log.md
   ```

### Manual Verification

1. Read `docs/backend/README.md` and verify a new developer can navigate to any backend feature doc within 2 clicks
2. Verify `docs/backend/services/order-execution.md` has a prominent `LIVE_TRADING_ENABLED=false` notice
3. Open any `docs/backend-legacy/` file and verify the original content is unmodified (diff against git history)
4. Verify `docs/README.md` cross-references point to `docs/backend/` and `src/apps/`

---

## Complexity Tracking

No violations to justify. This is a documentation-only migration with no architectural complexity.
