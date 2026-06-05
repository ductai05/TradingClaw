# UI Behavior Contract: TradingClaw Tier 2 UI Redesign

## Shared Components

### FilterBar

- Accepts select filter definitions, search configuration, current values, and change handlers.
- Renders accessible labels for each filter.
- Emits value changes without mutating caller-owned state.
- Supports clearing filters when the caller supplies a clear handler.

### StatusBadge

- Accepts a status or severity value and optional label.
- Maps active, triggered, stopped, critical, warning, info, success, and neutral variants to consistent accessible visual treatments.
- Does not use color as the only state indicator.

### ViewModeToggle

- Accepts `grid` or `list` value and a change handler.
- Renders two icon buttons with clear selected state.
- Preserves layout dimensions between states.

### DataTable

- Accepts column definitions and rows.
- Renders responsive table markup with optional row actions.
- Shows an empty state when rows are empty.

### CardSkeleton

- Renders stable placeholder cards for loading states.
- Supports a configurable count without resizing after load.

## Page Contracts

### Bots

- Filters: status, strategy, symbol, search.
- View modes: grid and list.
- Empty state appears when filtered results are empty.
- Existing loading, error, create wizard, and detail drawer behavior remains available.

### Alerts

- Stats: total active alerts, unread active alerts, critical active alerts.
- Filters: type, severity, symbol, date.
- Bulk actions: acknowledge all and dismiss all update local alert display state.
- Pagination: changing filters resets to the first page.

### Journal

- Calendar sidebar marks dates with saved entries.
- Form captures date, symbol, type, entry price, exit price, PnL, notes, and tags.
- Entry list supports search and filtering.
- AI Tutor feedback panel appears for each entry without requiring provider settings.
- Local storage read failures return an empty list.

### Settings

- Supported tabs: Profile, API Credentials, Notifications, Appearance.
- Unsupported tabs: AI and LLM are not added.
- Credentials tab is visual polish only and preserves existing credential actions.
- Notifications and Appearance expose grouped, responsive controls and live preview.

## Browser Verification Contract

- Start dev server on port 5174.
- Open `/bots`, `/alerts`, `/journal`, and `/settings`.
- Capture screenshots for Bots grid, Bots list, Alerts, Journal, Settings Profile, Settings Notifications, and Settings Appearance.
- Check console for rendering errors after navigation and key interactions.
