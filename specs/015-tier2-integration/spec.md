# Feature Specification: Tier 2 Integration

**Feature Branch**: `015-tier2-integration`

**Created**: 2026-06-04

**Status**: Draft

**Input**: User description: "Create the integration specification for merging the 4 Tier 2 worktrees. Read the specifications of the 4 features located under specs/014-credential-flow/, specs/014-tier2-ui-redesign/, specs/014-reports-api/, and specs/014-llm-settings/. Identify the file overlaps and points of integration such as the main Settings page, the app routing configuration, common UI layouts, and the global styles. Focus on how the overlapping settings tabs will be combined, how routes will be exposed, and how shared component libraries will be unified."

**Integration Source Inventory**: The four source worktrees are `tier2/credential-flow`, `tier2/ui-redesign`, `tier2/reports-api`, and `tier2/llm-settings`. The merge inventory identifies overlapping work in the Settings shell, Settings tests, Credentials tab, design appendix, Spec Kit feature metadata, and project current-plan pointer. Route exposure, root layout, shared UI components, runtime environment typing, and global styles are integration checkpoints even when only one feature branch directly changed them.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Combine Settings Tabs (Priority: P1)

An authenticated user can open Settings and see one coherent tab set that includes Profile, API Credentials, AI / LLM, Notifications, and Appearance. The tab navigation keeps the redesigned responsive layout while exposing the AI / LLM tab and direct query-param access for every tab.

**Why this priority**: Settings is the highest-conflict surface. Credential Flow, UI Redesign, and LLM Settings all depend on the same user workspace, and a broken tab merge would hide delivered Tier 2 functionality.

**Independent Test**: Render Settings through the protected app route and through direct Settings page tests. Verify the final tab set, query-param activation, invalid-tab fallback, tab switching, responsive navigation, and state views for loading, empty, unauthorized, validation, and network states.

**Acceptance Scenarios**:

1. **Given** an authenticated user opens `/settings`, **When** the page renders, **Then** the visible settings tabs are Profile, API Credentials, AI / LLM, Notifications, and Appearance.
2. **Given** the user opens `/settings?tab=llm`, **When** Settings renders, **Then** the AI / LLM panel is selected and the other settings tabs remain reachable.
3. **Given** the user opens `/settings?tab=unknown`, **When** Settings renders, **Then** the page falls back to Profile without crashing or hiding the tab navigation.
4. **Given** the Settings navigation is rendered on mobile, tablet, and desktop widths, **When** the user switches tabs, **Then** labels and controls remain readable without horizontal scrolling.

---

### User Story 2 - Preserve Credential and LLM Secret Boundaries (Priority: P1)

An authenticated settings user can add, rotate, and delete exchange credentials from the polished Credentials tab while also configuring AI / LLM provider preferences in the AI / LLM tab. Secret-bearing values remain short-lived and are never shown outside active password inputs.

**Why this priority**: The integration combines two secret-handling features. Any regression that exposes raw exchange keys, provider keys, or auth tokens is unacceptable.

**Independent Test**: Exercise the merged Credentials tab and AI / LLM tab with mocked shared API responses. Verify add, rotate, delete confirmation, provider selection, model selection, usage controls, usage dashboard, usage log, loading states, error states, and secret hygiene.

**Acceptance Scenarios**:

1. **Given** the Credentials tab has no saved credentials, **When** the user submits valid Binance Testnet credential values, **Then** the dialog closes, success feedback appears, and the refreshed card list shows masked metadata only.
2. **Given** an existing credential card is visible, **When** the user rotates or deletes it, **Then** the action uses the existing credential boundary, shows clear feedback, and refreshes the visible metadata.
3. **Given** the AI / LLM tab is open, **When** the user selects a provider and enters a provider key, **Then** the key input uses password semantics and clears after save or failed-save handling.
4. **Given** provider credential persistence or usage APIs are unavailable, **When** the user interacts with AI / LLM settings, **Then** the tab shows an explicit backend-gap, mock, or empty state without storing or displaying raw provider secrets.

---

### User Story 3 - Expose Tier 2 Routes Consistently (Priority: P2)

An authenticated trader can reach the merged Tier 2 surfaces through the protected app routing and existing shell navigation: Bots, Alerts, Journal, Reports, and Settings. The legacy Profile route continues to redirect to the Profile settings tab.

**Why this priority**: The four branches deliver separate page-level capabilities. The merged application must make each page reachable without route drift or shell regressions.

**Independent Test**: Render the app route configuration with memory router entries for `/bots`, `/alerts`, `/journal`, `/reports`, `/settings`, `/settings?tab=credentials`, `/settings?tab=llm`, and `/profile`. Verify protected route behavior, lazy page rendering, redirect behavior, sidebar links, bottom navigation links, breadcrumbs, and command-palette entries where present.

**Acceptance Scenarios**:

1. **Given** an authenticated user navigates through the app shell, **When** they select Bots, Alerts, Journal, Reports, or Settings, **Then** the expected Tier 2 page renders inside the shared layout.
2. **Given** the user opens `/profile`, **When** routing resolves, **Then** the user is redirected to `/settings?tab=profile`.
3. **Given** the Reports page is opened with mock mode enabled, **When** the page renders, **Then** all Reports panels remain demoable without requiring the backend.
4. **Given** the Reports page is opened with mock mode disabled, **When** real data sources are loading, empty, unauthorized, malformed, or unavailable, **Then** each affected panel shows its own state without substituting unlabeled demo data.

---

### User Story 4 - Unify Shared Components, Layouts, and Styles (Priority: P2)

A reviewer can inspect the merged frontend and find one shared Tier 2 component library, one coherent protected layout, and one consolidated visual system across Bots, Alerts, Journal, Reports, and Settings.

**Why this priority**: The UI Redesign branch introduces reusable controls while the Reports and LLM branches add local page controls. The integration must prevent duplicated table, filter, badge, skeleton, and card patterns from becoming permanent divergence.

**Independent Test**: Review the merged shared component exports, page composition, visual states, responsive screenshots, and design documentation. Verify reusable controls are used where they fit and any justified local exception is documented.

**Acceptance Scenarios**:

1. **Given** Bots, Alerts, Journal, Reports, and Settings render in the app shell, **When** common filters, status indicators, view toggles, tables, skeletons, and cards appear, **Then** they follow the shared Tier 2 component conventions.
2. **Given** a page requires a table or log view, **When** the shared table component satisfies the behavior, **Then** the page uses the shared component instead of a duplicate local implementation.
3. **Given** global layout and style changes from the worktrees are merged, **When** the app is viewed at 360 px, 768 px, and desktop widths, **Then** protected layout, topbar, sidebar, bottom navigation, tab rails, and page panels do not overlap or create horizontal scrolling.
4. **Given** design documentation is updated after the merge, **When** Appendix A and B are reviewed, **Then** implemented components are marked once as available and missing components are not listed as already implemented elsewhere.

### Edge Cases

- If multiple branches changed generated Spec Kit metadata, the final metadata points to `specs/015-tier2-integration` and does not retain a stale 014 feature pointer.
- If multiple branches changed the project current-plan pointer, the final project guidance must not point to only one Tier 2 source branch during integration planning.
- If a test from the UI Redesign branch asserts that AI or LLM settings are absent, the final merged test expectation is updated because AI / LLM is now part of the integrated Tier 2 Settings surface.
- If the UI Redesign branch left Add Credential unavailable, the final Credentials tab uses the implemented Add Credential dialog from Credential Flow while preserving the redesigned visual grouping.
- If LLM Usage Log was implemented with a local table before the shared table existed, the final merge either uses the shared table or documents why the local table remains.
- If Reports adds runtime mock-mode typing, the final environment typing remains additive and does not hardcode API URLs, WebSocket URLs, Supabase keys, or browser-exposed secrets.
- If backend APIs are unavailable during verification, Reports and AI / LLM show explicit mock, empty, unauthorized, or backend-gap states rather than silent substitutions.
- If malformed Journal local storage exists, the Journal page falls back to a usable empty state.
- If global styles from any branch alter shared tokens or layout spacing, the merged pages remain readable and visually consistent across the required widths.
- If a merge conflict affects documentation, implemented components are not duplicated between available and missing lists.
- If any feature imports a component that was renamed or moved during integration, the page must fail tests until the import and documentation are reconciled.
- Live trading remains disabled by default, and no route, report, credential, or LLM behavior enables order execution.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The merged application MUST expose the protected routes `/bots`, `/alerts`, `/journal`, `/reports`, and `/settings`.
- **FR-002**: The merged application MUST keep `/profile` as a redirect to `/settings?tab=profile`.
- **FR-003**: Settings MUST expose Profile, API Credentials, AI / LLM, Notifications, and Appearance as one final tab set.
- **FR-004**: Settings tab navigation MUST support direct access for every final tab through the `tab` query parameter and MUST recover safely from unknown tab values.
- **FR-005**: The final Settings navigation MUST preserve the UI Redesign responsive layout, active-state treatment, keyboard accessibility, and readable tab labels.
- **FR-006**: The UI Redesign branch exclusion of AI or LLM tabs MUST be treated as branch-local scope only and MUST NOT remove AI / LLM from the integrated Settings surface.
- **FR-007**: The Credentials tab MUST combine UI Redesign visual polish with Credential Flow add, rotate, delete confirmation, loading, success, error, retry, and masked metadata behavior.
- **FR-008**: The Add Credential flow MUST support Binance and Binance Testnet, require API key and secret key values, allow an optional key label, and use the existing credential boundary.
- **FR-009**: Credential and LLM secret-bearing fields MUST use password semantics and MUST clear raw input values after submit, cancel, close, or safe failed-save handling.
- **FR-010**: Raw API keys, secret keys, provider keys, auth tokens, exchange credentials, and browser-exposed secrets MUST NOT appear in rendered output, logs, URLs, browser storage, source examples, docs, demos, screenshots, or persistent frontend state.
- **FR-011**: AI / LLM Settings MUST expose provider configuration, usage limits, usage dashboard cards, manual refresh, and usage log states from the LLM Settings feature.
- **FR-012**: AI / LLM provider credential persistence MUST use the existing shared API client and existing credential boundary where supported, and MUST show explicit unsupported or mock states where backend constraints prevent persistence.
- **FR-013**: AI / LLM Settings MUST NOT introduce backend Python APIs, database migrations, SQL files, polling, live trading, paper trading, sandbox order execution, or order execution behavior.
- **FR-014**: Reports MUST keep the Reports API Integration behavior, including real data mapping, period selection, independent panel states, and explicit mock-mode fallback.
- **FR-015**: Bots, Alerts, Journal, and Settings page redesign behavior from UI Redesign MUST remain available after the Reports, Credential Flow, and LLM merges.
- **FR-016**: Shared Tier 2 components MUST be unified into one common component library for reusable filters, status badges, view mode toggles, data tables, card skeletons, page states, and glass surfaces where behavior matches.
- **FR-017**: Page-local controls that duplicate shared component behavior MUST either migrate to the shared component or document a behavior-based exception in the integration plan.
- **FR-018**: Global styles and layout changes MUST preserve the existing protected app shell, topbar, sidebar, bottom navigation, route outlet behavior, theme behavior, and responsive readability.
- **FR-019**: All frontend application code MUST remain under `src/web/src`.
- **FR-020**: Frontend runtime configuration MUST come from `VITE_*` values and MUST NOT hardcode Supabase keys, API URLs, WebSocket URLs, auth tokens, or browser-exposed secrets.
- **FR-021**: All API calls introduced or retained by the merged Tier 2 features MUST go through the shared frontend API client with loading and error states.
- **FR-022**: The final design documentation MUST consolidate all four branch updates into one coherent Appendix A/B update, without listing implemented components as missing.
- **FR-023**: The 014 feature specification directories from each source branch MUST remain available as source artifacts, while final active Spec Kit metadata for this branch points to `specs/015-tier2-integration`.
- **FR-024**: The merged test suite MUST include coverage for Settings tab integration, credential add/rotate/delete, AI / LLM controls and states, Reports data states, shared component behavior, route exposure, and responsive layout expectations.
- **FR-025**: The integration MUST include a minimal runnable demo or quickstart path that verifies `/bots`, `/alerts`, `/journal`, `/reports`, `/settings?tab=credentials`, and `/settings?tab=llm`.
- **FR-026**: The integration MUST preserve `LIVE_TRADING_ENABLED=false` as the default and MUST NOT add or enable trading execution.

### Key Entities *(include if feature involves data)*

- **Integrated Settings Tab Set**: The final Settings navigation model containing Profile, API Credentials, AI / LLM, Notifications, and Appearance, including direct query-param selection and fallback behavior.
- **Credential Workflow State**: The user-visible exchange credential add, rotate, delete, loading, error, success, retry, and masked metadata states.
- **LLM Settings State**: Provider configuration, masked provider credential status, usage limit controls, usage dashboard, usage log, refresh status, mock state, empty state, and backend-gap state.
- **Reports Data State**: The per-panel forecast, anomaly, sentiment, and signal data states, including real, loading, empty, unauthorized, malformed, error, and explicit mock fallback.
- **Route Exposure Set**: The protected routes and redirects that make Tier 2 pages reachable from the app shell and direct URLs.
- **Shared Tier 2 Component Library**: Common UI controls and display primitives used across Tier 2 pages, including filters, status labels, view toggles, tables, skeletons, cards, page states, and glass surfaces.
- **Integration Overlap Inventory**: The merge-risk register for shared Settings, Credentials, Settings tests, design documentation, Spec Kit metadata, current-plan guidance, runtime typing, route exposure, root layout, and global style checkpoints.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A user can reach Profile, API Credentials, AI / LLM, Notifications, and Appearance from `/settings` and by direct `tab` query parameters in under 10 seconds during browser verification.
- **SC-002**: A user can reach `/bots`, `/alerts`, `/journal`, `/reports`, and `/settings` through the protected app shell, and `/profile` redirects to the Profile settings tab.
- **SC-003**: The frontend production build completes successfully after all four source worktrees are integrated.
- **SC-004**: The frontend test suite completes successfully with tests covering merged Settings tabs, credential flow, AI / LLM controls, Reports data states, shared UI components, and route exposure.
- **SC-005**: Browser verification captures screenshots for Bots, Alerts, Journal, Reports, Settings Profile, Settings Credentials, Settings AI / LLM, Settings Notifications, and Settings Appearance.
- **SC-006**: Bots, Alerts, Journal, Reports, and Settings render without horizontal scrolling or overlapping controls at 360 px, 768 px, and desktop widths.
- **SC-007**: Reports shows distinguishable real, mock, loading, empty, unauthorized, malformed, and error states where those states are simulated or available.
- **SC-008**: A source, test, documentation, and browser-console audit finds no raw API key, secret key, provider key, auth token, exchange credential, Supabase key, or browser-exposed secret introduced by the integration.
- **SC-009**: The final design appendix lists every implemented Tier 2 shared component and branch-specific component once, and no implemented component remains listed as missing.
- **SC-010**: The final merge inventory reports zero unresolved conflicts in Settings, Credentials, Settings tests, design documentation, Spec Kit metadata, route exposure, shared components, runtime typing, global styles, and layout files.
- **SC-011**: `LIVE_TRADING_ENABLED=false` remains the default, and no live, paper, sandbox, or testnet order execution path is introduced by the integration.

## Assumptions

- The four Tier 2 worktrees are the source artifacts for this integration specification.
- The UI Redesign exclusion of AI / LLM settings and credential creation was a parallel-work boundary, not a final product requirement.
- The existing protected app routing, authentication boundary, shared API client, toast system, shell layout, and theme provider remain the integration baseline.
- Reports uses existing backend sources where available and explicit mock mode where configured.
- LLM provider persistence and usage APIs may be unavailable or constrained; explicit backend-gap, mock, and empty states are acceptable for the integrated Tier 2 release.
- No backend application code, database migration, SQL script, exchange execution behavior, or live trading behavior is required for this integration spec.
- Browser verification may use mock data where authentication or backend availability prevents a full real-data run, provided the UI labels the state honestly.
