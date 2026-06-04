# Research: TradingClaw Tier 2 UI Redesign

## Decision: Put shared controls in `src/web/src/components/shared`

**Rationale**: Existing reusable frontend primitives live in this directory. Placing `FilterBar`, `StatusBadge`, `ViewModeToggle`, `DataTable`, and `CardSkeleton` there avoids feature-specific duplication and matches current imports.

**Alternatives considered**: A new `features/shared` directory was rejected because it would split reusable UI primitives across two locations.

## Decision: Preserve existing data hooks and API boundaries

**Rationale**: Bots, Alerts, Profile, and Credentials already have hooks or APIs that route through the shared client. The redesign is visual and interaction-focused, so it should compose around existing data sources instead of adding ad hoc calls.

**Alternatives considered**: Replacing data hooks with local fixtures was rejected because it would violate the shared-client discipline and conflict with Reports API work.

## Decision: Use local UI state for filters, pagination, view mode, and bulk actions

**Rationale**: The required interactions are page-local and can be verified without backend changes. This keeps the feature independent from backend and parallel Tier 2 work.

**Alternatives considered**: Persisting all filters to route query parameters was rejected for this pass because the goal requires page redesign and Browser verification, not sharable filter URLs.

## Decision: Keep Journal on localStorage

**Rationale**: The goal explicitly allows localStorage if no backend journal API exists. Existing journal storage already uses localStorage, so the redesign can expand the data shape while preserving local persistence.

**Alternatives considered**: Adding a backend Journal API was rejected as out of scope and would require backend docs, contracts, and migrations.

## Decision: Implement paginated Alerts instead of infinite scroll

**Rationale**: Pagination is easier to test deterministically, easier to verify visually, and sufficient for the required alert triage workflow.

**Alternatives considered**: Infinite scroll was rejected because it adds scroll-state complexity without clear benefit for this UI redesign.

## Decision: Treat AI Tutor panels as local explanatory UI

**Rationale**: Journal requires an AI Tutor feedback panel, but the LLM settings tab belongs to a different feature. A static or rule-based local feedback panel satisfies the UI requirement without introducing LLM configuration.

**Alternatives considered**: Connecting Tutor feedback to an LLM provider was rejected because it would overlap `F-LLM-SETTINGS`.
