# Data Model: TradingClaw Tier 2 UI Redesign

## Bot Display Item

Represents an existing bot simulation summary shown on the Bots page.

**Fields**:

- `id`: Stable identifier.
- `name`: User-facing bot name.
- `status`: One of active, triggered, or stopped.
- `strategy`: Strategy label.
- `symbol`: Trading symbol.
- `pnl`: Displayable profit and loss value or derived fallback.
- `allocation`: Optional display value for capital allocation.
- `timeframe`: Optional display value for bot timeframe.
- `alertCount`: Number of linked alerts.

**Relationships**: Rendered by BotCard and filtered by FilterBar. Selected Bot Display Item opens the existing detail drawer.

## Alert Display Item

Represents an alert row or card shown on the Alerts page.

**Fields**:

- `id`: Stable alert identifier.
- `type`: Alert category.
- `severity`: Critical, warning, or info.
- `symbol`: Optional trading symbol.
- `title`: Short alert summary.
- `message`: Detailed alert copy.
- `timestamp`: Created time.
- `unread`: Whether the alert contributes to unread count.
- `dismissed`: Whether the alert is hidden from active results.

**Relationships**: Alert stats derive from active alerts. FilterBar and pagination operate on non-dismissed alerts.

## Journal Entry

Represents a locally stored trade journal entry.

**Fields**:

- `id`: Stable local identifier.
- `date`: Entry date.
- `symbol`: Trading symbol.
- `type`: Trade or note type.
- `entryPrice`: Optional numeric entry price.
- `exitPrice`: Optional numeric exit price.
- `pnl`: Optional numeric profit and loss.
- `notes`: Free-form trader notes.
- `tags`: List of user-defined tags.
- `feedback`: AI Tutor display text generated locally for this UI scope.
- `createdAt`: Creation timestamp.
- `updatedAt`: Last updated timestamp.

**Validation**:

- Date, symbol, type, and notes must be present to create a complete entry.
- Price and PnL fields may be blank, but numeric values must parse as finite numbers.
- Malformed localStorage payloads fall back to an empty list.

## Settings Preference

Represents existing settings data and local preferences surfaced in redesigned tabs.

**Fields**:

- `profileFields`: Existing profile form values.
- `notificationPreferences`: Existing notification preference toggles.
- `appearancePreferences`: Existing theme and display preferences.
- `credentialMetadata`: Existing masked credential rows.

**Relationships**: Settings tabs compose existing tab components and preserve existing save, retry, and credential management behavior.

## Shared UI Control State

Represents reusable interaction state owned by the page using the shared components.

**Fields**:

- `filters`: Map of filter keys to selected values.
- `search`: Search text.
- `viewMode`: Grid or list.
- `page`: Current page number for paginated datasets.
- `pageSize`: Number of records per page.

**State Transitions**:

- Changing a filter resets paginated lists to page 1.
- Dismissing alerts removes them from active paginated results.
- Toggling view mode preserves filters and selected records.
