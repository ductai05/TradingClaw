# Contract: Credential Flow

## Component Contract: AddCredentialDialog

### Props

| Prop | Type | Required | Behavior |
| --- | --- | --- | --- |
| `open` | boolean | Yes | Controls dialog visibility. |
| `loading` | boolean | No | Disables submit and cancel actions while a submit is pending. |
| `onSubmit` | function | Yes | Receives `exchangeName`, `apiKey`, `secretKey`, and optional `keyLabel`. |
| `onOpenChange` | function | Yes | Receives next open state and clears form values when closing. |

### Required UI Behavior

- The dialog title is "Add credential".
- Exchange selector options are Binance and Binance Testnet.
- API key input is required.
- Secret key input is required and uses password semantics.
- Optional label input may be empty.
- Submit is disabled while loading or while required fields are empty.
- Cancel or close clears all form values.
- Successful submit clears all form values and delegates dialog closure to the parent.
- No raw secret values are logged or rendered outside active input fields.

## API Helper Contract

The feature uses existing frontend helpers only:

| Helper | Purpose | Request |
| --- | --- | --- |
| `listCredentials()` | Fetch masked credential metadata. | `GET /credentials` through the shared API client. |
| `rotateCredential(input)` | Save or rotate selected exchange credentials. | `PUT /credentials/{exchangeName}` with `api_key`, `secret_key`, and optional `key_label`. |
| `deleteCredential(exchangeName)` | Delete selected exchange credential. | `DELETE /credentials/{exchangeName}`. |

## Settings Tab Integration Contract

- `CredentialsSettingsTab` owns the add dialog open state.
- `CredentialManagement` receives an add action that opens the add dialog.
- Add submit calls the same rotation mutation used by card rotate.
- Query cache updates and invalidation reuse `useRotateCredential` and `useDeleteCredential`.
- Error handling and success feedback are emitted by credential mutation hooks.
- The card list refreshes after add, rotate, and delete success.
