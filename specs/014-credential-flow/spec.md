# Feature Specification: Credential Flow

**Feature Branch**: `tier2/credential-flow`

**Created**: 2026-06-03

**Status**: Draft

**Input**: User description: "Implement only F-CREDENTIAL-FLOW for TradingClaw Tier 2. Create the Add Credential workflow in Settings > Credentials, including Add Credential dialog, Binance and Binance Testnet exchange selector, required API key and password secret fields, optional key label, submit through the existing credential API, success and error toasts, redesigned credential cards, edit or rotate flow, delete confirmation, strict frontend secret hygiene, required build and test gates, design documentation updates, and browser verification screenshots."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Add a Credential (Priority: P1)

An authenticated trader can open Settings, switch to Credentials, add a Binance or Binance Testnet credential, and see the saved credential metadata after a successful submit.

**Why this priority**: Adding a credential is the primary flow. Without it, the Credentials tab cannot support exchange setup or later sandbox workflows.

**Independent Test**: Render the Credentials tab with a fake credential API, open the Add Credential dialog, fill every field, submit, assert the existing credential rotation API receives the selected exchange, API key, secret key, and optional label, assert success feedback appears, and assert the refreshed credential metadata is shown without raw secret values.

**Acceptance Scenarios**:

1. **Given** the Credentials tab has no saved credentials, **When** the user opens the Add Credential dialog and submits valid Binance Testnet credentials, **Then** the dialog closes, success feedback appears, and a credential card appears with masked metadata only.
2. **Given** the Add Credential dialog is open, **When** the user omits the API key or secret key, **Then** submission is blocked and the user can correct the missing required field.
3. **Given** a credential submit fails, **When** the API returns an error, **Then** the dialog remains usable, secret values are not logged or rendered, and error feedback explains that the save failed.

---

### User Story 2 - Review and Rotate Credentials (Priority: P2)

An authenticated trader can review saved credential cards and use the edit action to rotate an existing credential without exposing the stored secret.

**Why this priority**: Traders need confidence that saved credentials exist and can be rotated, while the application must avoid displaying raw credential material.

**Independent Test**: Render a list of existing credential metadata, assert each card shows exchange, optional label, masked API key, status, and available dates when present, click edit, submit replacement values, and assert the rotation API is called for the selected exchange without pre-filling or displaying the old secret.

**Acceptance Scenarios**:

1. **Given** one or more credentials exist, **When** the Credentials tab loads, **Then** each card shows exchange name, optional label, masked API key, status, and created or updated date when available.
2. **Given** a credential card is visible, **When** the user selects edit and submits replacement API and secret values, **Then** success feedback appears and the refreshed card metadata reflects the latest credential state.

---

### User Story 3 - Delete Credentials Safely (Priority: P3)

An authenticated trader can delete a saved credential only after explicit confirmation that names the target exchange.

**Why this priority**: Deletion is destructive and should be deliberate, but it can ship after the add and rotate path because it does not create credentials.

**Independent Test**: Render an existing credential card, click delete, assert a confirmation dialog opens with the exchange name, cancel without API calls, confirm deletion, assert the existing delete API is called once, and assert success or error feedback is shown.

**Acceptance Scenarios**:

1. **Given** a credential exists, **When** the user clicks delete, **Then** a confirmation dialog opens and names the selected exchange.
2. **Given** the delete confirmation is open, **When** the user cancels, **Then** no delete request is made and the credential card remains visible.
3. **Given** the delete confirmation is open, **When** the user confirms deletion, **Then** the delete API is called and the list updates after success.

---

### Edge Cases

- If the credential list request is loading, the Credentials tab shows a loading state and keeps actions stable.
- If the credential list request fails, the Credentials tab shows a recoverable error state without exposing tokens, API keys, or secret keys.
- If the user closes or cancels the Add Credential dialog, all form values, including secret values, are cleared.
- If a submit succeeds or fails, raw API keys and secret keys are not written to the browser console, URL, query string, local storage, session storage, or persistent frontend state.
- If the exchange selector is changed, the submitted credential targets the selected exchange namespace only.
- If a credential has no label or date metadata, the card remains readable and does not render placeholder implementation text.
- If the user repeatedly clicks submit or delete, loading states prevent duplicate requests for the same action.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The system MUST provide an Add Credential dialog from Settings > Credentials.
- **FR-002**: The dialog MUST let users select exactly one exchange namespace from Binance and Binance Testnet before submit.
- **FR-003**: The dialog MUST require an API key value and a secret key value before submitting.
- **FR-004**: The secret key input MUST be visually and semantically treated as a password field.
- **FR-005**: The dialog MUST allow an optional key label.
- **FR-006**: Submitting valid dialog values MUST call the existing credential rotation capability for the selected exchange.
- **FR-007**: The system MUST show clear loading, success, and error feedback for credential submit, rotate, list, and delete actions.
- **FR-008**: The system MUST clear API key and secret key form values after successful submit, after cancel, and after dialog close.
- **FR-009**: Credential cards MUST show exchange name, optional label, masked API key, status, and created or updated date when metadata is available.
- **FR-010**: Credential cards MUST provide an edit action that opens a rotation flow for the selected exchange without displaying any previously stored secret.
- **FR-011**: Credential cards MUST provide a delete action that opens a confirmation dialog before deletion.
- **FR-012**: The delete confirmation MUST identify the selected exchange and require explicit confirmation before calling the existing delete capability.
- **FR-013**: After successful create, rotate, or delete, the credential list MUST refresh so visible metadata reflects the latest server state.
- **FR-014**: Raw API keys, secret keys, auth tokens, and credential secrets MUST NOT be rendered, logged, stored in browser storage, added to URLs, or persisted in frontend state after the active form lifecycle.
- **FR-015**: All credential HTTP calls MUST use the shared frontend API client and existing credential API functions with error handling.
- **FR-016**: Frontend implementation MUST remain under the approved frontend source root and use the established component stack and styling conventions.
- **FR-017**: The implemented credential UI MUST be covered by unit tests for add, rotate, delete confirmation, loading, error, and secret hygiene behavior.
- **FR-018**: Credential-related design documentation MUST be updated only where it describes the implemented Settings credential components.
- **FR-019**: No backend endpoint, database migration, live trading behavior, or exchange execution behavior is added by this feature.

### Key Entities *(include if feature involves data)*

- **Credential Metadata**: User-visible saved credential summary containing exchange name, optional label, masked API key, status, and available date metadata.
- **Credential Form Submission**: Short-lived user input containing selected exchange, API key, secret key, and optional label.
- **Delete Confirmation Target**: The selected credential metadata used to name and confirm a destructive delete action.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A user can add a Binance or Binance Testnet credential from Settings > Credentials in under 2 minutes during browser verification.
- **SC-002**: Credential add, rotate, and delete actions show user-visible success or error feedback within 1 second after the mocked or local API response resolves.
- **SC-003**: Unit tests cover all three user stories and pass with the required frontend test command.
- **SC-004**: The production build completes successfully after the credential flow is implemented.
- **SC-005**: Browser verification captures empty state, add dialog, credential card list, and delete confirmation screenshots.
- **SC-006**: Manual browser console inspection shows no raw API key, secret key, auth token, or credential secret output during add, rotate, or delete flows.

## Assumptions

- Existing authentication and routing already allow authenticated users to reach Settings > Credentials.
- Existing credential API functions are the source of truth for list, rotate, and delete requests.
- The saved credential response contains masked metadata only and does not expose raw credential secrets.
- No new backend or database work is required for this feature.
- Live trading and exchange order execution are out of scope and remain disabled by default.
- Frontend mock or test utilities may be used for unit and browser verification when real authenticated credentials are unavailable.
