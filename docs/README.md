# TradingClaw Documentation (`docs/`)

Documentation hub for the **TradingClaw** team (CSC10011 - SE for AI). Goal: any team member can **read -> choose work -> implement -> merge** without guessing from the code.

**v1 MVP scope:** SC-01, SC-02, SC-05, SC-06, SC-08, SC-10. Do not implement SC-03, SC-04, SC-07, or SC-09 unless the constitution is amended.

**Project constitution** (required before every PR): [`.specify/memory/constitution.md`](../.specify/memory/constitution.md)

---

## Developer Workflow (Overview)

```mermaid
flowchart TD
  onboard[Onboarding_15_30min] --> pickWork{Work_type}
  pickWork -->|New_feature| speckit[Spec_Kit_chain]
  pickWork -->|Task_in_existing_feature| readSpec[Doc_specs_00N]
  speckit --> specify["/speckit-specify"]
  specify --> plan["/speckit-plan"]
  plan --> tasks["/speckit-tasks"]
  tasks --> implement["/speckit-implement"]
  readSpec --> implement
  implement --> code[Code_by_layer]
  code --> gates[PR_Quality_Gates]
  gates --> merge[Merge]
```

---

## Step 0 - Onboarding (First Time, ~30 Minutes)

Read in this order. This is enough to understand **what to build** and **which constraints apply**:

| # | File | Purpose |
|---|------|---------|
| 1 | [`.specify/memory/constitution.md`](../.specify/memory/constitution.md) | Four architecture layers, LLM chain, MVP scope, quality gates |
| 2 | [`architecture/overview.md`](architecture/overview.md) | External / View / Controller / Model layers and data flow |
| 3 | [`design/scenarios.md`](design/scenarios.md) | 10 scenarios; **for v1, read SC-01, 02, 05, 06, 08, and 10 carefully** |
| 4 | [`nfr.md`](nfr.md) | P0/P1 requirements for latency, security, quota, and test coverage |
| 5 | [`../README.md`](../README.md) | Local development, environment variables, and root repo structure |

After this step, choose the work branch: a **new feature** (Spec Kit) or a **task in an existing feature** (skip to Step 3).

---

## Step 1 - New Feature (Spec Kit)

Use this when adding a new capability such as an endpoint, agent, migration, or screen. Do **not** code directly without a spec.

### 1.1 Create a Feature Branch (Recommended)

In Cursor, run the slash command or ask an agent:

| Command | Action |
|---------|--------|
| `/speckit-git-feature` | Create a feature branch with an ordinal number and short name |
| `/speckit-git-validate` | Check that the branch name follows the convention |

Common convention: `001-short-name` or `002-smart-order-api`, matching the folder `docs/specs/00N-short-name/`.

### 1.2 Spec Kit Chain (Required by the Constitution)

The order is **fixed**:

```
/speckit-specify  ->  /speckit-plan  ->  /speckit-tasks  ->  /speckit-implement
```

| Command | Input | Output (in `docs/specs/00N-.../`) |
|---------|-------|-----------------------------------|
| **`/speckit-specify`** | Feature description in Vietnamese or English | `spec.md` with user stories, FRs, acceptance criteria, and implemented SC-xx items |
| **`/speckit-plan`** | `spec.md` + constitution | `plan.md` with technical approach, Constitution Check, and file paths |
| **`/speckit-tasks`** | `plan.md` + design artifacts | `tasks.md` with ordered, dependency-aware, assignable tasks |
| **`/speckit-implement`** | `tasks.md` | Code and tests for each task |

**Optional before planning:**

| Command | When to Use |
|---------|-------------|
| `/speckit-clarify` | The spec is still ambiguous; asks up to 5 questions and updates `spec.md` |
| `/speckit-checklist` | The feature needs its own acceptance checklist |
| `/speckit-analyze` | After `tasks.md`; checks drift across spec / plan / tasks / constitution |

Current feature configuration: [`.specify/feature.json`](../.specify/feature.json) points to `docs/specs/001-update-documentation`.

Feature index: [`specs/README.md`](specs/README.md).

### 1.3 Required Content in `spec.md`

Each feature **must** list:

- Which **SC-xx** items are implemented (v1 only: 01, 02, 05, 06, 08, 10)
- Which **NFR P0** requirements are affected, referencing IDs in `nfr.md`
- Which documentation files will be updated, such as API or schema documents

---

## Step 2 - Choose Documentation While Coding (by Change Type)

This is the **priority reading stack for coding agents and developers**. Read the matching set for the task; you do not need to read all of `docs/`.

### 2.1 Matrix: Work Type -> File

| Work Type | Required Reading | Additional Reading if Relevant |
|-----------|------------------|--------------------------------|
| **Business flow / acceptance** | [`design/scenarios.md`](design/scenarios.md), matching SC-xx section | [`design/wireframes.md`](design/wireframes.md) for UI |
| **Schema / migration** | [`architecture/database-design.md`](backend/architecture/database-design.md) | [`src/db/`](../src/db/) for actual SQL |
| **REST / WebSocket** | [`api/endpoints.md`](backend/api/endpoints.md) | `docs/api/openapi.yaml` when available (NFR-M-03) |
| **DTO / types** | [`api/data-contracts.md`](backend/api/data-contracts.md) | `src/apps/schemas/` |
| **LLM / quota / fallback** | [`api/llm-providers.md`](api/llm-providers.md) | `nfr.md` (NFR-P-05, NFR-A-03, NFR-S-05) |
| **ML inference** | [`architecture/ml-models.md`](architecture/ml-models.md) | Scenario SC-01 / SC-02 |
| **Security / audit** | `nfr.md` (Security section) | SC-06 in `scenarios.md` |

### 2.2 Matrix: v1 Scenario -> Tables & API

| SC | Scenario | Main Tables (v1) | API / Behavior Documentation |
|----|----------|------------------|------------------------------|
| **01** | XAI Signal | `signals`, `signal_explanations`, `orders.signal_id` | Insight agent + signal endpoints from the feature spec/plan |
| **02** | News & Sentiment | `news_articles`, `market_sentiment`, `assets` | Crawl/ingest + read APIs |
| **05** | Smart Orders | `smart_orders`, `smart_order_events`, `orders` | `POST/GET /api/v1/smart-orders`, evaluate |
| **06** | Exchange Onboarding | `exchange_credentials`, `audit_logs` | `/api/v1/credentials/*`, withdrawal permission rejection |
| **08** | Portfolio Sync | `balances`, `portfolio_snapshots`, `portfolio_balances` | Portfolio sync, cron, and manual sync |
| **10** | Cost Governance | `api_usage_logs`, `quota_config`, `semantic_cache`, `system_logs` | `/api/v1/llm-usage/*`, admin |

### 2.3 By Role

| Role | Reading Order When Taking a Task |
|------|----------------------------------|
| **Backend** | `spec.md` -> `scenarios.md` -> `database-design.md` -> `data-contracts.md` -> `backend-endpoints.md` |
| **Frontend** | `spec.md` -> `wireframes.md` -> `backend-endpoints.md` -> `data-contracts.md` |
| **Full-stack** | Backend stack + `wireframes.md` |
| **QA** | `scenarios.md` edge cases -> `nfr.md` -> `spec.md` acceptance -> `tasks.md` |

---

## Step 3 - Implement

### 3.1 Backend (FastAPI)

Layer order from the constitution, with dependencies moving inward:

```
schemas/  ->  services/  ->  repositories/  ->  api/routes/
```

Backend folder structure, summarized from [`api/endpoints.md`](backend/api/endpoints.md):

```
src/apps/
|-- main.py              # router registration
|-- api/routes/          # HTTP handlers
|-- schemas/             # Pydantic, matching data-contracts
|-- services/            # business rules
|-- repositories/        # Supabase/PostgreSQL
|-- external/            # Binance, VNDirect
`-- core/                # settings, encryption, llm
```

**Checklist for each backend task:**

1. Identify the task's **SC-xx** scenario.
2. Read the **main flow and edge cases** in `scenarios.md`.
3. Schema: read `database-design.md` and `src/db/`; if a table is missing, add a new forward-only migration file named `src/db/00N_*.sql`.
4. Contract: update `backend/api/endpoints.md` and `openapi.yaml` when available.
5. Add code and tests in `src/apps/tests/`.
6. Check related **NFR P0** requirements such as JWT, RLS, audit logging, and quota if the task calls an LLM.

### 3.2 Frontend (Vite + React)

1. `wireframes.md` for layout and expected payloads.
2. `backend-endpoints.md` / OpenAPI for typed clients.
3. `data-contracts.md` for response shapes that must stay aligned with the backend.
4. Implement frontend application code under `src/web/src`.
5. Read Supabase keys, API URLs, WebSocket URLs, and browser-exposed configuration from `VITE_*` environment variables.
6. Use the shared API client for all API calls and implement loading and error states.
7. Use shadcn/ui, Radix UI, and TailwindCSS for UI consistency.
8. Do not log auth tokens in production builds.

### 3.3 Use an AI Agent (Cursor) Effectively

When prompting an agent to implement, **attach or @ mention**:

```
@docs/design/scenarios.md        (matching SC-xx section)
@docs/specs/00N-.../spec.md      (current feature)
@docs/specs/00N-.../tasks.md     (current task)
@docs/architecture/database-design.md   (if touching DB)
@docs/api/data-contracts.md      (if touching types)
@docs/api/backend-endpoints.md   (if touching API)
@docs/api/llm-providers.md       (if touching LLM)
@docs/nfr.md                     (if touching a P0 gate)
@.specify/memory/constitution.md (always for large features)
```

You do not need to feed the agent a large Mermaid diagram. Prioritize contracts and scenario text.

---

## Step 4 - Before Opening a PR

| Check | Source |
|-------|--------|
| Feature only implements declared v1 SC items | Constitution Section V |
| Every related **NFR P0** has tests or evidence | `nfr.md` |
| LLM goes through `AgentOrchestrator`, with cache + `api_usage_logs` | `llm-providers.md` |
| Migrations are forward-only; do not modify merged `001`/`002` files | `database-design.md` Section 4 |
| Documentation is included in the same PR when API/schema changes | `backend-endpoints.md`, `database-design.md` |
| Frontend code stays under `src/web/src` and uses shared API clients | Constitution Section VII |
| Frontend runtime config comes from `VITE_*` variables, with no production token logging | Constitution Section VII |
| Frontend UI uses shadcn/ui, Radix UI, and TailwindCSS | Constitution Section VII |
| Backend coverage is >= 80% on services/routes (NFR-M-01) | CI `pytest --cov` |
| PR description cites verified NFR IDs | Constitution Quality Gates |

**Priority order when documents conflict:**

1. `src/db/` as the actual schema
2. `architecture/database-design.md`
3. Running FastAPI code + `backend/api/endpoints.md`
4. `architecture/overview.md`
5. Wireframes / older specs

If drift is found, fix the documentation or open an issue; do not merge silently.

---

## `docs/` Folder Structure

```
docs/
|-- README.md          <- process + index (this file)
|-- nfr.md             <- NFR P0/P1/P2 IDs to cite in PRs
|-- backend/           <- ACTIVE backend documentation (migrated 2026-05-23)
|-- backend-legacy/    <- ARCHIVED pre-migration backend docs
|-- specs/             <- Spec Kit per feature
|-- api/               <- legacy endpoints, DTOs, LLM contract (see backend/)
|-- architecture/      <- legacy overview, database-design, ml-models (see backend/)
|-- design/            <- scenarios, wireframes
|-- testing/           <- project-wide test plan, frontend testing, Bruno guide
`-- management/        <- charter when available
```

---

## File Index (Coding-first)

### Root

| File | When to Open |
|------|--------------|
| [`nfr.md`](nfr.md) | Verify P0/P1 requirements before merge; cite NFR IDs in PRs |
| [`backend/README.md`](backend/README.md) | **Backend documentation hub** — reading order, feature-to-doc map, all backend services |

### `specs/` - Spec Kit

| File | When to Open |
|------|--------------|
| [`specs/README.md`](specs/README.md) | List `00N-...` features |
| `specs/00N-.../spec.md` | **Start every feature here** for WHAT & WHY |
| `specs/00N-.../plan.md` | After specify, for HOW |
| `specs/00N-.../tasks.md` | Assignable tasks to execute one by one |
| `specs/00N-.../checklists/` | Spec quality gates |

Current example: [`001-update-documentation/spec.md`](specs/001-update-documentation/spec.md).

### `api/` - Implementation Contracts

| File | When to Open |
|------|--------------|
| [`backend-endpoints.md`](api/backend-endpoints.md) | Legacy routes reference (see [`backend/api/endpoints.md`](backend/api/endpoints.md)) |
| [`data-contracts.md`](api/data-contracts.md) | Legacy DTOs (see [`backend/api/data-contracts.md`](backend/api/data-contracts.md)) |
| [`llm-providers.md`](api/llm-providers.md) | Legacy LLM chain (see [`backend/api/llm-providers.md`](backend/api/llm-providers.md)) |

### `architecture/`

| File | When to Open |
|------|--------------|
| [`overview.md`](architecture/overview.md) | Four-layer architecture, agents, and flows |
| [`database-design.md`](architecture/database-design.md) | **DB source of truth** for v1/v2 tables, RLS, and indexes |
| [`ml-models.md`](architecture/ml-models.md) | Kronos, FinBERT, Llama, and AI integration |

### `design/`

| File | When to Open |
|------|--------------|
| [`scenarios.md`](design/scenarios.md) | Acceptance and edge cases for all 10 SC items |
| [`wireframes.md`](design/wireframes.md) | UI and API payloads for each screen |

---

## Quick Reading by Purpose

| Purpose | Start From |
|---------|------------|
| **First time entering the project** | Step 0 onboarding table -> constitution |
| **New feature** | Step 1 Spec Kit -> `specs/00N-.../` |
| **Existing task in `tasks.md`** | Step 2 matrix -> Step 3 implement |
| **API-only change** | `backend-endpoints.md` + `data-contracts.md` + matching SC in `scenarios.md` |
| **DB-only change** | `backend/architecture/database-design.md` + `src/db/` |
| **LLM-only change** | `backend/api/llm-providers.md` + SC-09/10 in `scenarios.md` |
| **New frontend screen** | `wireframes.md` + `backend-endpoints.md` |
| **PR review** | Constitution + NFR P0 + `spec.md` acceptance |

---

## Repository Links

| Location | Content |
|----------|---------|
| [`src/apps/`](../src/apps/) | FastAPI backend (new structure) |
| [`src/db/`](../src/db/) | SQL source of truth for the schema |
| [`src/web/`](../src/web/) | Vite + React frontend |
| [`docs/backend/`](backend/) | Active backend documentation |
| [`docs/backend-legacy/`](backend-legacy/) | Archived pre-migration backend docs |
| [`.specify/`](../.specify/) | Spec Kit templates, constitution, workflows |
| [`README.md`](../README.md) | Environment setup and local development |
