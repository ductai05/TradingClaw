# Research: Bot Engine Simulation, Monitor Agent API & Tutor Agent API

**Input**: Feature specification from `specs/005-bot-engine-agents/spec.md`

## R1: Existing Architecture Patterns (Phase 1–2)

**Decision**: Replicate the established `route → service → repository/store` layering from Phase 1–2.

**Rationale**: The codebase follows a consistent pattern:
- Routes in `src/apps/api/routes/` — thin HTTP handlers, catch exceptions, translate to HTTP status
- Services in `src/apps/services/` — business logic, injected via `Depends()`
- Repositories in `src/apps/repositories/` — data access (Supabase)
- Schemas in `src/apps/schemas/` — Pydantic request/response models
- External in `src/apps/external/` — exchange connectors behind protocols

Phase 3A introduces a new pattern: **in-memory store** (replacing repository for simulation state). This is a dict-based singleton managed on `app.state`, similar to how `WebSocketManager` is stored on `app.state.ws_manager`.

**Alternatives considered**: Using a repository with Supabase persistence — rejected per spec (no DB migrations in Phase 3A).

## R2: In-Memory Simulation Store Design

**Decision**: Single `SimulationStore` class stored on `app.state.simulation_store`, keyed by `(user_id, simulation_id)`.

**Rationale**: 
- The store must be user-scoped (FR-025: each user sees only their own simulations).
- Using `app.state` follows the Phase 2 pattern (`app.state.ws_manager`, `app.state.registry`).
- A dict of `{simulation_id: Simulation}` with user_id filtering is the simplest correct approach.
- Thread safety is handled by asyncio's single-threaded event loop (no real threading concerns for in-memory dict operations).

**Alternatives considered**: 
- Per-user dict nesting `{user_id: {sim_id: Simulation}}` — rejected, adds complexity for marginal benefit.
- Redis-backed store — rejected, no new dependencies allowed.

## R3: Trailing Stop Evaluation Logic

**Decision**: Pure function `evaluate_trailing_stop(state, tick) → (updated_state, alert_or_none)` with `Decimal` arithmetic.

**Rationale**:
- Using `Decimal` for price comparisons prevents floating-point errors (spec assumes string prices, Decimal internally).
- Pure function design makes the logic trivially testable without any HTTP or async infrastructure.
- The function takes immutable inputs and returns new state + optional alert — functional style.

**Alternatives considered**: Class-based evaluator with mutable state — rejected, harder to test and reason about.

## R4: OCO Evaluation Logic

**Decision**: Pure function `evaluate_oco(state, tick) → (updated_state, alert_or_none)` with `Decimal` arithmetic.

**Rationale**: Same as R3. OCO checks two thresholds and fires exactly one alert. Pure function design.

**Alternatives considered**: Unified evaluator class for all order types — possible but premature abstraction for only 2 types.

## R5: Tutor Agent Template Approach

**Decision**: Python string templates with parameter substitution — no Jinja2, no LLM.

**Rationale**:
- The spec explicitly requires deterministic, rule-based explanations (FR-024).
- Python f-strings or `str.format()` are sufficient for parameter-substituted explanations.
- No new dependencies needed.
- Templates live in the tutor service module, not in external files.

**Alternatives considered**: 
- Jinja2 templates — rejected, would add a dependency for minimal benefit.
- Separate template files — rejected, complicates deployment for 4 templates.

## R6: Monitor Agent Health Check Design

**Decision**: Monitor health aggregates from `app.state` objects that already exist (ws_manager, simulation_store) plus a static "backend" check.

**Rationale**: 
- `WebSocketManager` already exists on `app.state.ws_manager`.
- `SimulationStore` will be on `app.state.simulation_store`.
- Health checking just verifies these objects exist and returns their basic metrics.
- No external HTTP calls or database queries needed.

**Alternatives considered**: Background health-check loop — rejected, overengineered for Phase 3A.

## R7: BackgroundTasks Compatibility

**Decision**: Bot engine evaluation logic is synchronous/pure. The REST tick endpoint calls it directly — no BackgroundTasks needed for single-tick processing. BackgroundTasks integration is reserved for future bulk-tick or WebSocket-to-engine piping.

**Rationale**: 
- Single tick processing is <1ms (NFR-001), so it can be synchronous in the request handler.
- The evaluation functions are pure and don't block the event loop.
- Making them BackgroundTasks-compatible means they have no FastAPI/Starlette imports and accept plain data — which they already do as pure functions.

**Alternatives considered**: Always wrapping in BackgroundTasks — rejected, adds latency for no benefit when processing is <1ms.

## R8: Dependency Injection Pattern

**Decision**: Follow the Phase 1–2 `_get_service()` pattern where routes define a `_get_service` factory function used with `Depends()`. For bot/monitor/tutor services that depend on `app.state`, use `Request`-based resolution (same as market_data routes).

**Rationale**: Consistent with existing codebase. The `_get_service(request: Request)` pattern from `market_data.py` line 30-32 is the exact template.

**Alternatives considered**: Global service singletons — rejected, breaks testability.

## R9: Price Type Convention

**Decision**: All API-facing prices are `str` (matching Phase 2 `Ticker` convention). Internal engine logic uses `Decimal` for comparisons.

**Rationale**: The existing `Ticker` model uses `str` for all price fields. Consistency is more important than convenience. The conversion `str → Decimal → str` happens inside the engine service.

**Alternatives considered**: Using `float` — rejected, floating-point precision issues with financial data.
