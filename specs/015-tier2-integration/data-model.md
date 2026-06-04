# Data Model: Tier 2 Integration

## Integrated Settings Tab Set

**Purpose**: Defines the final Settings navigation and active panel state.

**Fields**:

- `id`: one of `profile`, `credentials`, `llm`, `notifications`, `appearance`
- `label`: user-visible tab label
- `icon`: tab icon used by the Settings navigation
- `queryParam`: value accepted by `/settings?tab=...`
- `activeState`: whether the tab is currently selected

**Validation Rules**:

- Unknown query values fall back to `profile`.
- `llm` is required in the final integrated tab set.
- The final tab set must remain keyboard accessible and readable at mobile, tablet, and desktop widths.

**State Transitions**:

- `ready -> selected tab`: user clicks tab or opens direct query-param URL.
- `unknown tab -> profile`: user opens unsupported tab value.
- `loading/network/empty/unauthorized/validation -> ready`: existing Settings state controls resolve or retry.

## Credential Workflow State

**Purpose**: Represents the visible exchange credential lifecycle in Settings.

**Fields**:

- `exchangeName`: `binance` or `binance_testnet`
- `keyLabel`: optional user label
- `maskedApiKey`: masked credential metadata only
- `status`: credential connection or backend status
- `createdAt` and `updatedAt`: optional metadata dates
- `operation`: `list`, `add`, `rotate`, or `delete`
- `operationState`: `idle`, `loading`, `success`, `error`, or `retryable`

**Validation Rules**:

- Add and rotate require API key and secret key values.
- Secret fields use password semantics.
- Raw credential values are cleared after submit, cancel, close, or safe failed-save handling.
- Old secrets are never prefilled during rotate.

**State Transitions**:

- `idle -> add dialog open -> submitting -> success -> refreshed list`
- `idle -> rotate dialog open -> submitting -> success -> refreshed list`
- `idle -> delete confirmation open -> deleting -> success -> refreshed list`
- Any submitting state can move to `error` while keeping raw secrets out of logs and persistent state.

## LLM Settings State

**Purpose**: Represents AI / LLM provider configuration and usage visibility.

**Fields**:

- `provider`: OpenAI, Anthropic, Google AI, Groq, or Local / Ollama
- `maskedCredentialStatus`: masked or unsupported status only
- `model`: provider-specific model choice
- `temperature`: number from 0.0 to 2.0
- `maxTokens`: positive token limit
- `limitWindow`: Per Hour, Per Day, Per Month, Per Year, or Unlimited
- `budgetUsd`: optional budget amount
- `softLimitPercent`: soft threshold
- `hardLimitPercent`: hard threshold
- `usageSummary`: total spent, remaining budget, requests, tokens, utilization
- `usageLogRows`: timestamp, model, agent, token counts, cost, request id
- `dataState`: real, mock, empty, loading, error, or backend gap

**Validation Rules**:

- Provider keys are password inputs only and are never displayed in full.
- Provider keys are not stored in localStorage or sessionStorage.
- Unsupported backend credential persistence is shown as an explicit state.
- Manual refresh is allowed, but polling is not introduced.

**State Transitions**:

- `provider selected -> key entered -> save attempted -> cleared input`
- `usage idle -> manual refresh -> mock/empty/error state`
- `limit type changed -> summary recalculated`

## Reports Data State

**Purpose**: Represents the state of Reports panels after API integration.

**Fields**:

- `period`: This Week, Last Week, This Month, or Custom
- `forecastState`: real, mock, loading, empty, unauthorized, malformed, or error
- `anomalyState`: real, mock, loading, empty, unauthorized, malformed, or error
- `sentimentState`: mock, empty, loading, malformed, or error
- `signalState`: real, mock, loading, empty, unauthorized, malformed, or error
- `mockMode`: explicit runtime flag state

**Validation Rules**:

- Mock data is used only when mock mode is explicitly enabled.
- Real-mode failures do not silently substitute demo data.
- Each panel owns its loading, empty, unauthorized, malformed, and error state.

## Route Exposure Set

**Purpose**: Defines routes that must remain reachable after the merge.

**Fields**:

- `path`: route path
- `protected`: whether route requires authentication
- `target`: page or redirect target
- `navigationSurface`: sidebar, bottom nav, command palette, breadcrumb, or direct URL

**Validation Rules**:

- `/bots`, `/alerts`, `/journal`, `/reports`, and `/settings` render inside the protected root layout.
- `/profile` redirects to `/settings?tab=profile`.
- Direct Settings query params activate the expected tab.

## Shared Tier 2 Component Library

**Purpose**: Represents shared UI primitives used across merged Tier 2 pages.

**Fields**:

- `componentName`
- `owningPath`
- `intendedUse`
- `pageConsumers`
- `documentedStatus`: implemented, missing, or local exception

**Validation Rules**:

- Implemented shared components are not also listed as missing in design documentation.
- Page-local duplicates are either migrated or documented as exceptions.
- Components follow the existing shadcn/ui, Radix UI, TailwindCSS, and lucide conventions.

## Integration Overlap Inventory

**Purpose**: Tracks merge risk and resolution status.

**Fields**:

- `filePath`
- `branchesChanged`
- `conflictType`
- `resolutionOwner`
- `finalRule`
- `verification`

**Validation Rules**:

- All direct textual conflicts must have a final rule before implementation tasks begin.
- Generated Spec Kit metadata always resolves to `specs/015-tier2-integration`.
- Integration checkpoints must be tested even if they do not conflict textually.
