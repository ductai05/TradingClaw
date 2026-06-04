# Data Model: Credential Flow

## CredentialExchangeOption

Represents the exchange namespace a user can select while adding credentials.

| Field | Type | Validation |
| --- | --- | --- |
| `value` | string | Must be `binance` or `binance_testnet`. |
| `label` | string | Must be user-visible and non-empty. |

## CredentialFormSubmission

Represents short-lived dialog input submitted to the credential rotation capability.

| Field | Type | Validation |
| --- | --- | --- |
| `exchangeName` | string | Required, one of the supported exchange option values. |
| `apiKey` | string | Required after trimming for validation, not logged, not persisted after form lifecycle. |
| `secretKey` | string | Required after trimming for validation, password input, not logged, not persisted after form lifecycle. |
| `keyLabel` | string or undefined | Optional, trimmed, omitted when empty. |

## CredentialRecord

Existing frontend metadata record shown in credential cards.

| Field | Type | Validation |
| --- | --- | --- |
| `id` | string | Stable card key. |
| `exchangeName` | string | Identifies backend exchange namespace. |
| `providerLabel` | string | User-visible exchange label. |
| `label` | string | User label or generated metadata label. |
| `maskedValue` | string | Masked API key metadata only. Raw values are forbidden. |
| `status` | string | One of connected, disconnected, error, or pending. |
| `permissions` | string array | Optional metadata badges. |
| `createdAt` | string or undefined | Optional metadata date. |
| `updatedAt` | string or undefined | Optional metadata date. |

## DeleteConfirmationTarget

Represents the credential selected for destructive deletion.

| Field | Type | Validation |
| --- | --- | --- |
| `credential` | CredentialRecord | Required while the dialog is open. |
| `confirmed` | boolean | Delete API call may occur only after explicit user confirmation. |

## State Transitions

```text
Add dialog closed
  -> open add dialog
  -> edit transient form fields
  -> submit pending
  -> success: clear form, close dialog, refresh list
  -> error: keep dialog open, show error, allow correction
  -> cancel or close: clear form and close dialog

Credential card visible
  -> open rotate dialog
  -> submit replacement values
  -> success: close dialog, refresh list
  -> error: keep dialog open, show error

Credential card visible
  -> open delete confirmation
  -> cancel: close without API call
  -> confirm pending
  -> success: close dialog, refresh list
  -> error: keep dialog open, show error
```
