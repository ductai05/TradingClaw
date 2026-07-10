# Data Model: TradingClaw UI/UX Integration Improvement Program

This data model describes planning entities and future integration entities. It does not introduce database changes during planning.

## Auth Recovery Flow

- **Purpose**: Represents forgot-password, reset-password, and change-password journeys.
- **Fields**:
  - `email`
  - `recoveryState`
  - `oldPassword`
  - `newPassword`
  - `confirmPassword`
  - `status`
- **Rules**:
  - Password and token values are never logged or stored in docs/tests.
  - Reset session handling must preserve the reset-password route.

## Policy Document

- **Purpose**: Terms/tutorial content linked from registration and account menu.
- **Fields**:
  - `slug`
  - `title`
  - `markdownPath`
  - `lastReviewedAt`
- **Rules**:
  - Content must not contain secrets or live trading enablement instructions.

## Profile Summary

- **Purpose**: Account identity displayed in avatar/profile surfaces.
- **Fields**:
  - `fullName`
  - `riskLevel`
  - `profileState`
  - `avatarUrl`
  - `updatedAt`
- **Rules**:
  - `avatarUrl` requires backend/storage contract approval before durable implementation.
  - Risk level is display/profile state only and does not change trading execution behavior.

## Backend Connection Status

- **Purpose**: Header and dashboard state for backend connectivity.
- **Fields**:
  - `state`: `connected`, `checking`, `slow`, `disconnected`, `error`
  - `checkedAt`
  - `latencyMs`
  - `message`
- **Rules**:
  - Green maps to connected.
  - Yellow maps to checking, waiting, or slow.
  - Red maps to disconnected or error.

## Provider Configuration

- **Purpose**: OpenAI-compatible provider settings.
- **Fields**:
  - `customName`
  - `baseUrl`
  - `apiType`
  - `modelId`
  - `maxTokens`
  - `temperature`
  - `secretReference`
  - `status`
- **Rules**:
  - Raw API key must not be browser-stored by default.
  - Backend encrypted persistence requires route, schema, service, docs, tests, and demo.

## Credential Connection Status

- **Purpose**: Exchange credential state shown in settings and order panel.
- **Fields**:
  - `exchangeName`
  - `label`
  - `status`: `connected`, `pending`, `disconnected`, `invalid`, `error`
  - `lastCheckedAt`
  - `permissions`
  - `maskedValue`
- **Rules**:
  - Connected requires successful validation.
  - Disabled credentials show disconnected.
  - Failed validation shows invalid or error.
  - Raw keys are never returned.

## Bot Creation Draft

- **Purpose**: Existing bot simulation wizard state.
- **Fields**:
  - `strategy`
  - `symbol`
  - `riskLevel`
  - `parameters`
  - `reviewState`
  - `resultState`
- **Rules**:
  - Uses existing simulation backend.
  - Does not enable live trading.

## Journal Entry Draft

- **Purpose**: Journal modal entry state.
- **Fields**:
  - `date`
  - `symbol`
  - `tradeType`
  - `entryPrice`
  - `exitPrice`
  - `pnl`
  - `emotion`
  - `outcome`
  - `notes`
  - `tags`
- **Rules**:
  - Current persistence remains local fallback until backend audit approves a real contract.

## Market Asset Summary

- **Purpose**: Asset selector row and selected asset header.
- **Fields**:
  - `symbol`
  - `baseAsset`
  - `quoteAsset`
  - `name`
  - `icon`
  - `lastPrice`
  - `changePercent`
  - `fundingRate`
  - `dataState`
- **Rules**:
  - Funding rate may be unavailable for spot assets.
  - Static symbol fallbacks remain explicit until real asset endpoint is verified.

## Market Workspace State

- **Purpose**: Combined chart and order workspace state.
- **Fields**:
  - `symbol`
  - `timeframe`
  - `streamStatus`
  - `chartRange`
  - `selectedCredential`
  - `orderDraft`
  - `orderLog`
  - `tradeLog`
- **Rules**:
  - Chart auto-fit occurs only on first load or symbol/timeframe change.
  - Orders remain sandbox/Testnet or dry-run.

## Dashboard Data State

- **Purpose**: Dashboard widgets and unavailable reasons.
- **Fields**:
  - `portfolio`
  - `portfolioValue`
  - `marketTrend`
  - `botStatus`
  - `backendStatus`
  - `updatedAt`
  - `unavailableReason`
- **Rules**:
  - Widgets must distinguish loading, empty, unavailable, stale, unauthorized, and error states.

## ML Insight

- **Purpose**: Backend-mediated Kronos, FinBERT, or Isolation Forest result.
- **Fields**:
  - `model`
  - `inputSummary`
  - `output`
  - `confidence`
  - `status`
  - `generatedAt`
- **Rules**:
  - ML API key remains server-side.
  - Output must be labeled as predictive/sentiment/anomaly, not execution instruction.

## Mock Data Inventory

- **Purpose**: Track every fallback and replacement source.
- **Fields**:
  - `surface`
  - `filePath`
  - `mockPurpose`
  - `normalRuntimeUsed`
  - `replacementContract`
  - `removalDecision`
- **Rules**:
  - Removal requires verified real source and tests.

## API Gap Finding

- **Purpose**: Map requested frontend behavior to backend contract status.
- **Fields**:
  - `feature`
  - `frontendFile`
  - `backendEndpoint`
  - `status`
  - `risk`
  - `recommendation`
- **Rules**:
  - No contract implementation during audit-only phase.

## Database Audit Finding

- **Purpose**: Classify schema artifacts.
- **Fields**:
  - `tableOrMigration`
  - `classification`: `active`, `planned`, `legacy`, `unused`, `unsafe-to-remove`
  - `owners`
  - `referencedBy`
  - `action`
- **Rules**:
  - No schema migration without tests, docs, rollback notes, and approval.
