# Data Model: AI / LLM Settings

## LLMProvider

Represents a selectable provider in the Settings UI.

| Field | Type | Validation |
| --- | --- | --- |
| `id` | string | One of `openai`, `anthropic`, `google`, `groq`, `ollama` |
| `label` | string | User-visible provider name |
| `models` | string[] | At least one model per provider |
| `credentialStatus` | enum | `not_configured`, `mock_only`, `unsupported`, `saved` |

## LLMProviderConfigState

Represents the local provider configuration form.

| Field | Type | Validation |
| --- | --- | --- |
| `provider` | LLMProvider id | Required |
| `apiKey` | string | Password input only, cleared after save attempt |
| `model` | string | Must belong to selected provider |
| `temperature` | number | Minimum 0.0, maximum 2.0 |
| `maxTokens` | number | Positive integer |
| `saveState` | enum | `idle`, `saving`, `saved_mock`, `unsupported`, `error` |

## LLMUsageLimit

Represents cost governance settings shown in the UI.

| Field | Type | Validation |
| --- | --- | --- |
| `limitType` | enum | `hour`, `day`, `month`, `year`, `unlimited` |
| `budgetUsd` | number | Non-negative, disabled when unlimited |
| `softLimitPercent` | number | 0 to 100 |
| `hardLimitPercent` | number | 0 to 100 and greater than or equal to soft limit |

## LLMUsageSummary

Represents dashboard data from mock, empty, or future real sources.

| Field | Type | Validation |
| --- | --- | --- |
| `totalSpentUsd` | number | Non-negative |
| `remainingBudgetUsd` | number | Non-negative |
| `totalRequests` | number | Non-negative integer |
| `totalTokens` | number | Non-negative integer |
| `budgetUtilizationPercent` | number | 0 to 100 or capped at 100 for display |
| `source` | enum | `mock`, `empty`, `real` |

## LLMUsageLogEntry

Represents one table row in the usage log.

| Field | Type | Validation |
| --- | --- | --- |
| `timestamp` | string | ISO-like display value |
| `model` | string | Non-empty |
| `agent` | string | Non-empty or `Manual` |
| `promptTokens` | number | Non-negative integer |
| `completionTokens` | number | Non-negative integer |
| `totalTokens` | number | Sum of prompt and completion tokens |
| `costUsd` | number | Non-negative |
| `requestId` | string | Non-empty, safe identifier only |

## State Transitions

- Provider config starts as `idle`.
- Save attempt moves to `saving`.
- Unsupported backend validation moves to `unsupported` and clears `apiKey`.
- Mock-only fallback moves to `saved_mock` and clears `apiKey`.
- Unexpected errors move to `error` and clear `apiKey`.
- Usage refresh moves from ready state to a transient refreshing state, then back to mock or empty data without polling.
