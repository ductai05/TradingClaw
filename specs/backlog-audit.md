# TradingClaw Backlog Audit

**Date**: 2026-06-01
**Feature source**: `specs/008-audit-backlog-consolidation/`
**Evidence detail**: `specs/008-audit-backlog-consolidation/audit-results.md`

This document consolidates completed backend specs, verifies Spec 004 completion state, and converts future or deferred backend documentation into a prioritized backlog.

## Completed Spec Summary

| Spec | Status | Completed scope | Notes |
| --- | --- | --- | --- |
| 003 Backend Foundation | Complete | FastAPI backend under `src/apps/`, layered routes/services/repositories/schemas, Supabase JWT auth, profile CRUD, agent result ingestion, encrypted credential management, `.env.example`, backend docs, and tests. | `LIVE_TRADING_ENABLED=false` default established. |
| 004 Market Data and WebSocket | Verified complete or superseded | Market data schemas, exchange registry, Binance REST client, market data service and routes, WebSocket manager and route, docs, demos, and validation tasks. | VNDirect-specific connector and demo work is superseded by Spec 007 retirement. |
| 005 Bot Engine and Agents | Complete | In-memory trailing stop and OCO simulations, simulation store, deterministic Monitor Agent, deterministic Tutor Agent, bot routes, monitor routes, tutor routes, docs, demos, and tests. | No real order execution and no LLM dependency in this phase. |
| 006 Binance Sandbox Migration | Complete | Binance Testnet sandbox wrapper, canonical candles, balances, and orders routes, credential namespace migration, Testnet-only guards, OpenAPI tests, docs, demos, and Bruno updates. | Sandbox routes do not unlock live trading. |
| 007 VNDirect Retirement and Bot Engine Completion | Complete | Removed active VNDirect connector behavior, rejected `vndirect` provider and credential values, added provider purge and `llm_token_logs` migration, added WebSocket listener integration and background bot tick evaluation, retained sandbox-only execution. | Confirms VNDirect work from Spec 004 is closed by supersession. |

## Spec 004 Verification Result

| Outcome | Count | Meaning |
| --- | ---: | --- |
| Complete | 31 | Current codebase contains the expected file, relocated file, behavior, docs, or validation evidence. |
| Superseded | 4 | Original VNDirect or VNDirect-dependent expectation was intentionally replaced by Spec 007 retirement behavior. |
| Unresolved | 0 | No Spec 004 task lacks evidence or a supersession note. |

Spec 004 task checkboxes were updated in `specs/004-market-data-websocket/tasks.md`. Detailed evidence and the 35-row verification table are in `specs/008-audit-backlog-consolidation/audit-results.md`.

## Future Backlog Catalog

| ID | Item | Priority | Effort | Dependencies |
| --- | --- | --- | --- | --- |
| F001 | Smart-order lifecycle tests, `test_smart_orders.py` | P1 | M | Smart-order schema, service, route, auth, persistence |
| F002 | Guarded order execution tests, `test_orders.py` | P1 | M | Order execution service, sandbox execution, safety gates |
| F003 | LLM provider tests and mocked provider key handling | P2 | M | LLM provider abstraction, fake clients, secret hygiene |
| F004 | Agent orchestrator and fallback-chain tests | P2 | L | Agent orchestration design, provider abstraction, fallback policy |
| F005 | Quota service tests for cost governance | P2 | M | Token ledger, quota config, cost calculation rules |
| F006 | Signal explanation tests for XAI outputs | P2 | M | Insight Agent, signal persistence, explanation contract |
| F007 | Balance invariant tests | P1 | M | Balance schema, sandbox balances, invariant definitions |
| F008 | Semantic cache tests and DTOs | P3 | M | LLM provider work, cache schema, privacy review |
| F009 | Demo 10, signal generation | P2 | M | Insight Agent pipeline, signal DTOs, deterministic demo data |
| F010 | Demo 11, smart order persistence | P1 | M | Smart-order schema, routes, tests, auth |
| F011 | Demo 12, live order execution | P4 | XL | Proven paper/Testnet execution, live safety review, confirmation UX, idempotency, balance checks |
| F012 | Demo 13, LLM fallback | P3 | M | LLM provider abstraction, fallback policy, fake provider fixtures |
| F013 | Demo 14, cost governance | P2 | M | Token ledger, quota service, usage summary route |
| F014 | Guarded paper/Testnet/live order execution service | P1 | XL | Binance Sandbox service, credentials, idempotency, order records, safety gates, tests, demo |
| F015 | Kronos-Base price forecasting | P3 | XL | Model dependency review, data pipeline, evaluation dataset, serving plan |
| F016 | FinBERT news sentiment classification | P3 | L | News ingestion, model dependency review, sentiment schema |
| F017 | LLM reasoning, coaching, LangChain, or LangGraph orchestration | P3 | XL | LLM provider abstraction, privacy policy, prompt logging limits, fallback tests |
| F018 | Isolation Forest anomaly detection and RiskGuard support | P3 | L | Risk settings schema, portfolio data, anomaly dataset |
| F019 | Insight Agent XAI signal pipeline | P2 | XL | Forecasting or rules, sentiment inputs, signal persistence, explanation contract |
| F020 | `smart_orders` and `smart_order_events` persistence | P1 | L | Migration, RLS, service, route, tests, demo |
| F021 | `orders` table and order DTOs | P1 | L | Order execution spec, idempotency model, credential boundaries |
| F022 | LLM usage, quota config, provider-cost DTOs, and admin summaries | P2 | L | Existing `llm_token_logs`, quota config migration, auth roles |
| F023 | Portfolio balances, snapshots, and balance support tables | P2 | L | Balance service, exchange account read model, invariants |
| F024 | Tutor reports, psychology logs, and coaching history | P3 | L | Tutor report schema, privacy review, LLM or deterministic coaching policy |
| F025 | Backtest strategies, results, and OHLCV storage | P3 | XL | Historical data ingestion, strategy API, compute budget, persistence |
| F026 | Advanced order types, margin, futures, leverage, withdrawals, stop and OCO exchange order fields | P4 | XL | Safety constitution, exchange permissions, risk engine, mature order execution |
| F027 | Future Monitor Agent with news, sentiment, and LLM summaries | P3 | L | News and sentiment pipeline, LLM provider controls, monitor contract |
| F028 | Future Tutor Agent reports and behavioral coaching | P3 | L | Tutor report persistence, privacy review, optional LLM controls |
| F029 | Legacy or planned agent output ingestion endpoints | P4 | M | Product decision on typed agent-output storage |

## Recommended Next Feature Specs

| Recommended spec | Priority | Covers | Dependencies | Rationale |
| --- | --- | --- | --- | --- |
| Spec 009 Smart Order Persistence | P1 | F001, F010, F020 | `src/db` migration, RLS, bot simulation ownership, auth tests | Persisting smart-order state is the next durable backend step and supports later order execution. |
| Spec 010 Guarded Order Execution | P1 | F002, F014, F021 | Smart Order Persistence, Binance Sandbox service, credential boundaries, idempotency, safety review | Order execution is high-impact and must be isolated from live trading until paper/Testnet paths are proven. |
| Spec 011 Portfolio Integrity and Balances | P2 | F007, F023 | Sandbox balances, portfolio schema, invariant tests | Balance correctness is a prerequisite for any execution workflow that depends on available funds. |
| Spec 012 LLM Provider and Cost Governance | P2 | F003, F005, F012, F013, F022 | Existing `llm_token_logs`, fake provider fixtures, quota config | Provider use should not be added without usage accounting, quota enforcement, and secret hygiene tests. |
| Spec 013 Insight Agent Signal Pipeline | P2 | F006, F009, F015, F016, F019 | Signal persistence, deterministic model or rule contract, evaluation data | Insight work is product-visible but depends on a well-scoped data and explanation contract. |
| Spec 014 Agent Orchestration Runtime | P3 | F004, F017, F027 | LLM Provider and Cost Governance, fallback policy, privacy limits | Orchestration should follow provider controls, not precede them. |
| Spec 015 Tutor Reporting and Behavioral Coaching | P3 | F024, F028 | Tutor report persistence, privacy review, optional LLM controls | Tutor history and coaching are separable from current rule-based explanations. |
| Spec 016 Backtesting and Historical Data | P3 | F025 | OHLCV storage, historical ingestion, compute budget | Backtesting is broad enough to require its own persistence and performance plan. |

## Deferred and Context-Only Items

| Item | Decision | Reason |
| --- | --- | --- |
| Live order execution demo | Defer P4 | Must wait for paper/Testnet execution, safety review, confirmation UX, idempotency, credential gates, and balance checks. |
| Advanced exchange order types, margin, futures, leverage, and withdrawals | Defer P4 | Current safety model explicitly rejects these. They should not enter scope before mature order execution and risk controls exist. |
| Legacy or planned agent output ingestion endpoints | Dismiss unless revived | Current Monitor and Tutor routes provide deterministic Phase 3A behavior; typed legacy ingestion has no current product driver in active docs. |
| README and architecture index future rows | Context only | They duplicate canonical service, API, or architecture documents already cataloged. |
| Stale phase labels in endpoint docs | Context only | Current implemented route state is governed by specs 005 through 007 and this backlog audit. |

## Validation Summary

| Command | Result |
| --- | --- |
| `python -m pytest src/apps/tests/ -v` | Passed: 260 passed, 1 skipped, 2 warnings |
| `python -m pytest src/apps/tests/security/test_secret_hygiene.py -v` | Passed: 2 passed |
| `python -m pytest src/apps/tests/ -v --cov=src/apps --cov-report=term-missing --tb=short` | Passed: 260 passed, 1 skipped, 2 warnings, total coverage 92% |
| `rg -n "Future|Planned|Out of scope|out of scope|TODO|Deferred|planned|future" docs/backend` | Passed: 116 matches across 17 files; all cataloged or dismissed as context |
| `rg -n "VNDIRECT|vndirect|VNDirectClient|provider_retired|retired provider" src/apps .env.example docs/backend` | Passed: 6 matches, all in retirement or rejection tests |
| `rg -n "LIVE_TRADING_ENABLED" src/apps/core/config.py .env.example docs/backend` | Passed: false default remains in code and `.env.example` |
| `git diff --name-only` | Passed: tracked diffs limited to audit documentation and task files |
| `git diff --check` | Passed: no whitespace errors |

## Audit-Only Boundary

This backlog is intentionally documentation-only. No backend runtime code, frontend code, database migration, OpenAPI contract, test file, secret configuration, or trading logic is added. Existing tests and scans validate that the audit did not alter backend behavior.
