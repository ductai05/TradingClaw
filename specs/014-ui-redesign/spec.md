# Feature Specification: TradingClaw Tier 2 UI Redesign

**Feature Branch**: `tier2/ui-redesign`

**Created**: 2026-06-03

**Status**: Ready for planning

**Input**: User description: "Implement only F-UI-REDESIGN for TradingClaw Tier 2. Redesign Bots, Alerts, Journal, and Settings according to docs/design/ui-layout.md sections 3, 4, 5, and 7. Create shared UI components first, preserve parallel work boundaries, run the full Spec Kit workflow, verify with Browser screenshots, and keep unrelated Tier 2 features out of scope."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Manage Bots With Filters and View Modes (Priority: P1)

An authenticated trader can review bot simulations in a polished responsive workspace, filter by status, strategy, symbol, or search text, and switch between grid and list views without losing the current filtered result set.

**Why this priority**: Bots are the primary automation surface. The redesign is incomplete if traders cannot scan and compare bot status quickly.

**Independent Test**: Render the Bots page with representative bot data, verify filter controls narrow the visible results, verify grid and list controls switch layouts, and verify the responsive layout preserves one column on mobile and up to four columns on wide desktop.

**Acceptance Scenarios**:

1. **Given** multiple bot simulations with different statuses, strategies, and symbols, **When** the trader applies filters and search text, **Then** only matching bots remain visible and empty results are clearly handled.
2. **Given** filtered bot results, **When** the trader toggles between grid and list view, **Then** the same result set is shown in the selected layout.
3. **Given** a bot card is visible, **When** the trader hovers or focuses it, **Then** the card presents a clear interactive state without shifting surrounding content.

---

### User Story 2 - Review and Act on Alerts (Priority: P1)

An authenticated trader can scan alert counts, filter alerts by type, severity, symbol, and date, identify severity through consistent color treatment, bulk acknowledge or dismiss alerts, and move through paginated alert results.

**Why this priority**: Alerts are time-sensitive. The redesign must improve triage without changing alert delivery behavior owned by other features.

**Independent Test**: Render the Alerts page with mixed alert severities, verify stats counts, filter behavior, bulk actions, severity labels, and pagination.

**Acceptance Scenarios**:

1. **Given** unread, critical, warning, and info alerts, **When** the trader opens Alerts, **Then** total, unread, and critical counts are visible and accurate for the displayed dataset.
2. **Given** a mixed alert list, **When** the trader filters by severity, type, symbol, or date, **Then** the visible alert list and pagination reflect only matching alerts.
3. **Given** unread alerts are visible, **When** the trader chooses acknowledge all or dismiss all, **Then** the page updates the visible local alert state with clear feedback.

---

### User Story 3 - Capture and Review Journal Entries (Priority: P2)

An authenticated trader can use a journal page with a calendar sidebar, entry form, searchable entry list, tags, trade fields, and an AI Tutor feedback panel for each entry. If no backend journal API exists, journal entries persist locally.

**Why this priority**: Journal is a Tier 2 page requirement, but it does not block bot and alert triage.

**Independent Test**: Render the Journal page, create and filter an entry, reload local state through storage helpers, and verify feedback panels are present for saved entries.

**Acceptance Scenarios**:

1. **Given** the trader has no journal entries, **When** they open Journal, **Then** the entry form, calendar sidebar, and empty entry list are usable.
2. **Given** the trader completes date, symbol, type, entry price, exit price, PnL, notes, and tags, **When** they save, **Then** the entry appears in the list, the calendar marks the entry date, and the entry is retained locally.
3. **Given** saved entries exist, **When** the trader searches or filters, **Then** matching entries remain visible and each entry exposes an AI Tutor feedback panel without requiring an LLM settings implementation.

---

### User Story 4 - Polish Existing Settings Tabs (Priority: P2)

An authenticated user can navigate polished Profile, Credentials, Notifications, and Appearance tabs with better grouping, toggles, and live appearance preview while existing credential behavior remains unchanged.

**Why this priority**: Settings supports account confidence and preference management, but must avoid the separate LLM and credential-flow scopes.

**Independent Test**: Render Settings with each supported tab, verify Profile layout, Credentials visual polish, Notifications toggles, Appearance preview, tab navigation, and absence of a new AI or LLM tab.

**Acceptance Scenarios**:

1. **Given** the user opens Settings, **When** they navigate to Profile, **Then** profile fields are grouped in readable glass sections and saving still uses the existing profile workflow.
2. **Given** the user opens Credentials, **When** existing credential rows are rendered, **Then** they receive visual polish without new credential creation behavior.
3. **Given** the user opens Notifications or Appearance, **When** they change preferences or theme controls, **Then** the UI updates locally and remains grouped, readable, and responsive.

### Edge Cases

- If a filtered Bots or Alerts result set is empty, the page must show a clear empty state and preserve filter controls for recovery.
- If bot or credential data is loading, unauthorized, failed, or empty, the existing protected workflow states must remain visible and not be replaced by blank panels.
- If Journal storage contains malformed local data, the page must fall back to an empty journal rather than crashing.
- If Alerts pagination is filtered to fewer results than the current page, the page must return to a valid page.
- If Settings receives profile or credential API errors, the existing retry, unauthorized, and validation states must remain available.
- Frontend application code must remain under `src/web/src`.
- Browser-exposed configuration and secrets must not be hardcoded. Existing environment-backed configuration and shared clients remain the boundary for any data access.
- Production builds must not log auth tokens or raw secrets.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The UI MUST provide shared reusable `FilterBar`, `StatusBadge`, `ViewModeToggle`, `DataTable`, and `CardSkeleton` components for the redesigned pages.
- **FR-002**: The Bots page MUST provide status, strategy, symbol, and search filters.
- **FR-003**: The Bots page MUST provide grid and list view modes that operate on the same filtered bot dataset.
- **FR-004**: Bot cards MUST show a polished glass surface, bot status, symbol, strategy, PnL, and stable hover or focus treatment.
- **FR-005**: The Bots grid MUST adapt from one column on mobile to two columns on tablet and up to four columns on wide desktop.
- **FR-006**: The Alerts page MUST show an alert stats bar with total, unread, and critical counts.
- **FR-007**: The Alerts page MUST provide type, severity, symbol, and date filters.
- **FR-008**: Alert cards MUST distinguish critical, warning, and info severities with consistent labels and accessible color treatment.
- **FR-009**: The Alerts page MUST support acknowledge all and dismiss all bulk actions for the local alert dataset.
- **FR-010**: The Alerts page MUST include pagination or infinite scrolling for alert results.
- **FR-011**: The Journal page MUST include a calendar sidebar with marked entry dates.
- **FR-012**: The Journal page MUST include an entry form with date, symbol, type, entry price, exit price, PnL, notes, and tags.
- **FR-013**: The Journal page MUST show a searchable and filterable entry list.
- **FR-014**: The Journal page MUST include an AI Tutor feedback panel per entry without implementing LLM settings.
- **FR-015**: The Journal page MUST persist entries locally when no backend journal API is available.
- **FR-016**: The Settings page MUST polish only Profile, Credentials, Notifications, and Appearance tabs.
- **FR-017**: The Settings page MUST NOT add an AI or LLM tab.
- **FR-018**: The Settings Credentials tab MUST preserve existing credential API behavior and MUST NOT add the Add Credential dialog unless it already exists.
- **FR-019**: The redesigned pages MUST preserve existing shared API client usage for any existing API-backed data.
- **FR-020**: The redesigned pages MUST provide loading, empty, unauthorized, error, and retry states where those states already exist or are newly introduced by local UI state.
- **FR-021**: The implementation MUST update `docs/design/ui-layout.md` Appendix A and B only for the implemented UI redesign components and page updates.
- **FR-022**: The implementation MUST provide automated tests for new filtering, view mode, local persistence, and tab behavior.
- **FR-023**: The implementation MUST be visually verified in Browser at `/bots`, `/alerts`, `/journal`, and `/settings`, with screenshots for required states and tabs.

### Key Entities *(include if feature involves data)*

- **Bot Display Item**: A user-visible bot summary with name, status, strategy, symbol, PnL, allocation, timeframe, and simulation metadata already available to the Bots page.
- **Alert Display Item**: A user-visible alert with type, severity, symbol, title, message, timestamp, unread state, and dismissal state.
- **Journal Entry**: A locally saved trading note with date, symbol, type, entry price, exit price, PnL, notes, tags, and feedback text.
- **Settings Preference**: A user preference surfaced through Profile, Notifications, or Appearance tabs, including existing profile fields, notification toggles, and theme controls.
- **Shared UI Control State**: Filter values, selected view mode, selected page, selected settings tab, and loading or skeleton state needed to keep the redesigned pages predictable.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A trader can filter Bots by status, strategy, symbol, and search text and switch view modes in under 10 seconds during manual Browser verification.
- **SC-002**: Bots, Alerts, Journal, and Settings render without horizontal scrolling at 360 px, 768 px, and desktop widths.
- **SC-003**: Alerts filtering and pagination keep visible counts and pages consistent across at least 12 sample alerts.
- **SC-004**: A new Journal entry remains visible after a reload or storage rehydration test.
- **SC-005**: Profile, Credentials, Notifications, and Appearance settings tabs can each be opened from `/settings` without adding an AI or LLM tab.
- **SC-006**: The frontend production build completes successfully.
- **SC-007**: The frontend test suite completes successfully with tests covering the new shared components and page behaviors.
- **SC-008**: Browser verification captures screenshots for Bots grid, Bots list, Alerts, Journal, Settings Profile, Settings Notifications, and Settings Appearance.

## Assumptions

- Existing authentication, protected route behavior, profile workflow, bot simulation API integration, credential API integration, and toast system remain in place.
- No backend journal API is available for this task, so Journal entries use local browser storage.
- Alerts use the existing frontend alert data shape or local sample data until a separate API feature owns alert replacement.
- Reports mock data, LLM settings, and credential creation flow are separate Tier 2 tasks and are out of scope.
- Visual implementation follows `docs/design/ui-layout.md` sections 3, 4, 5, 7, and existing TradingClaw shadcn/Radix/Tailwind conventions.
