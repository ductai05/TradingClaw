# Research: TradingClaw UI/UX Integration Improvement Program

## Decision 1: Reuse Existing Frontend Architecture

**Decision**: Keep Vite React 19, TypeScript, Tailwind 4, shadcn/ui, Radix UI, lucide-react, TanStack Query, shared API client, and shared WebSocket client.

**Rationale**: Project instructions and existing code require this stack. The current app already has shared components, tests, auth, layout, API client, WebSocket client, and feature modules.

**Alternatives considered**:

- Add a new UI library. Rejected because existing shadcn/ui/Radix/Tailwind stack can satisfy the requested work.
- Rebuild screens from scratch. Rejected because several requested surfaces already have usable partial implementations.

## Decision 2: Phase A Starts First

**Decision**: Start implementation with auth, docs, terms, reset password, and change-password after approval.

**Rationale**: Auth paths are high support risk, self-contained, and do not require live trading, ML, market data, or schema cleanup.

**Alternatives considered**:

- Start with market. Rejected for first phase because chart/order/status work has higher interaction and safety risk.
- Start with API/DB audit. Rejected as first implementation phase because it is valuable but does not unlock the visible terms/reset defects. It remains a gate before broad data integration.

## Decision 3: Backend Status Must Be Real

**Decision**: Replace static "Real backend mode" with a real connection status sourced from health/status checks.

**Rationale**: Current topbar status only reflects mock mode, which can mislead users when backend is slow or unavailable.

**Alternatives considered**:

- Keep static mode label. Rejected because it does not satisfy connected/checking/error semantics.
- Infer from last successful page request only. Rejected because it conflates page data with global backend connectivity.

## Decision 4: Avatar Requires Contract Review

**Decision**: Plan avatar upload/update only after backend profile contract or storage contract is approved.

**Rationale**: Frontend maps `avatar_url`, but backend profile schema and `user_profiles` table do not currently support it.

**Alternatives considered**:

- Store avatar URL only in browser. Rejected because the user requested reflected profile behavior and because local-only storage can diverge from backend profile state.
- Add schema immediately. Rejected until DB audit and migration plan are complete.

## Decision 5: Provider Secrets Stay Server-Side By Default

**Decision**: Provider configuration must use backend encrypted persistence or an explicitly approved browser-storage design.

**Rationale**: OpenAI-compatible provider API keys are secrets. Browser storage is inappropriate by default.

**Alternatives considered**:

- Store provider keys in localStorage. Rejected due secret exposure risk.
- Store keys in VITE variables. Rejected because browser-exposed env values are public at runtime.

## Decision 6: Credential Connected Status Requires Real Validation

**Decision**: Connected status must require validation success, such as a balance or provider-specific permission check.

**Rationale**: Current backend verify endpoint validates provider namespace only. It does not prove the key can access balances or has safe permissions.

**Alternatives considered**:

- Trust returned credential metadata. Rejected because metadata can be stale or absent.
- Mark connected after save. Rejected because encrypted storage success does not prove exchange connectivity.

## Decision 7: Preserve Explicit Mock Mode

**Decision**: Remove mock data only when a verified backend/database/API replacement exists, while preserving explicit mock mode for tests and visual QA.

**Rationale**: The frontend README states normal runtime should not fabricate trading data, but explicit mock mode is useful and existing tests depend on deterministic fakes.

**Alternatives considered**:

- Delete all mock data now. Rejected because several features have no real replacement yet.
- Keep mock data in real mode. Rejected because it misleads users.

## Decision 8: Market Chart Work Should Be Measured

**Decision**: Use the existing lightweight-charts implementation and add measured fixes for drag/zoom stutter, flattened candles, context actions, and latest-candle framing.

**Rationale**: Current `CandlestickChart` already avoids `fitContent` on every data update. The next step is targeted improvement, not library replacement.

**Alternatives considered**:

- Replace chart library. Rejected until measured defects prove lightweight-charts cannot meet requirements.
- Disable user pan/zoom. Rejected because trading workspace users need chart control.

## Decision 9: ML Integration Is Backend-Mediated

**Decision**: TradingClaw frontend must consume ML outputs through main backend endpoints, not direct ML service calls.

**Rationale**: `docs/backend/deployment/ml-service-deployment.md` states the ML service is protected by a shared API key. That key must remain server-only.

**Alternatives considered**:

- Call ML service from frontend with an exposed key. Rejected due secret leakage.
- Use mock ML outputs as normal runtime. Rejected because predictions/sentiment/anomalies can influence trading decisions.

## Decision 10: Database Cleanup Is Audit-First

**Decision**: Classify database tables and migration artifacts before schema clean/optimize work.

**Rationale**: Existing migrations include current, planned, and future artifacts. Removing or changing them without classification can break assumptions and tests.

**Alternatives considered**:

- Drop unused-looking tables immediately. Rejected as unsafe.
- Ignore DB audit until implementation. Rejected because broad dashboard, ML, journal, avatar, and credential work may need schema decisions.
