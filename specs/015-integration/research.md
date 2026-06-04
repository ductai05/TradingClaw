# Research: Tier 2 Integration

## Decision: Merge branches in the order Credential Flow, UI Redesign, Reports API, LLM Settings

**Rationale**: Credential Flow and UI Redesign both modify the Credentials tab. Credential Flow should establish behavior first, then UI Redesign should contribute the visual shell. Reports API is mostly route-local and can merge after shared components exist. LLM Settings changes the Settings shell, so it should merge last after the redesigned Settings navigation is in place.

**Alternatives considered**:

- Merge UI Redesign first: rejected because it leaves the Credentials tab with an unavailable add action that must be replaced later.
- Merge LLM Settings before UI Redesign: rejected because it increases Settings shell churn and makes query-param tab handling easier to lose.
- Merge Reports last: rejected because Reports has fewer direct conflicts than LLM Settings and should not delay final Settings resolution.

## Decision: Treat branch-local exclusions as non-final

**Rationale**: UI Redesign excludes AI / LLM and Add Credential only to preserve parallel work boundaries. The integration spec requires both features in the final Settings surface.

**Alternatives considered**:

- Preserve the UI Redesign exclusion: rejected because it would hide delivered LLM Settings and Credential Flow work.
- Split AI / LLM into a separate route: rejected because the feature specification requires it inside Settings.

## Decision: Keep the UI Redesign Settings shell as the base

**Rationale**: UI Redesign adds tab query-param validation, responsive navigation, active-state accessibility, and polished layout. LLM Settings should be integrated into that shell rather than replacing it with the simpler branch-local Settings page.

**Alternatives considered**:

- Use the LLM Settings shell as the base: rejected because it lacks the final redesigned navigation behavior.
- Rebuild Settings from scratch: rejected because existing tested branch behavior is sufficient when merged carefully.

## Decision: Use shared Tier 2 components where behavior matches

**Rationale**: UI Redesign introduces shared primitives for filters, status badges, view mode toggles, data tables, and skeletons. Reports and LLM local table or state components should use those primitives when they satisfy feature behavior.

**Alternatives considered**:

- Keep every branch-local component unchanged: rejected because duplicated tables and controls would create permanent UI drift.
- Force all local components into shared primitives immediately: rejected where a local component has behavior not supported by the shared primitive. Those exceptions must be documented.

## Decision: Keep Reports real mode and mock mode explicitly separate

**Rationale**: Reports API requires real-mode failures to display as visible states rather than silently substituting demo data. `VITE_USE_MOCK_DATA=true` remains the explicit demo path.

**Alternatives considered**:

- Always fallback to demo data on real API failure: rejected because it misrepresents unavailable data as live data.
- Remove mock mode: rejected because local demo verification must remain possible without backend availability.

## Decision: Preserve frontend-only scope

**Rationale**: All four source specs are frontend-only or read-only frontend integration. No backend Python API, database migration, SQL file, or trading execution behavior is required to complete the merge.

**Alternatives considered**:

- Add backend LLM usage APIs during integration: rejected because LLM Settings explicitly documents this as a backend gap.
- Add credential backend changes during integration: rejected because Credential Flow uses existing credential APIs.
