# Research: Credential Flow

## Decision: Build a dedicated AddCredentialDialog component

**Rationale**: The existing rotate/delete confirmation dialog mixes destructive confirmation and replacement credential entry. A dedicated add dialog keeps first-time credential entry focused, supports the required exchange selector, and gives a clear form lifecycle for secret clearing.

**Alternatives considered**:

- Reuse `CredentialConfirmDialog` for add mode. Rejected because it would overload a confirmation component with a different primary flow and make the exchange selector conditional.
- Inline the add form in `CredentialManagement`. Rejected because the settings tab already has a compact card/list layout and the goal requires a dialog.

## Decision: Use existing rotateCredential as the add/upsert submit path

**Rationale**: The backend contract already saves or rotates credentials through the existing credential API. The goal explicitly says to use `rotateCredential()` and avoid backend changes.

**Alternatives considered**:

- Add a new `createCredential()` API helper. Rejected because it would duplicate the existing endpoint contract.
- Call the shared API client directly from the dialog. Rejected because the constitution requires feature API calls to go through the shared API abstraction.

## Decision: Keep secret values inside transient form state only

**Rationale**: The security requirement prohibits persistent frontend storage, logs, URLs, and rendered secret display. Local dialog state, cleared on submit and close, is the narrowest state scope that still supports user input.

**Alternatives considered**:

- Store form state in the settings tab. Rejected because it would keep secrets alive after the dialog closes.
- Store form state in TanStack Query mutation variables longer than required. Rejected beyond the unavoidable mutation call payload because visible persistent UI state must not retain secrets.

## Decision: Expand existing credential UI tests through TDD

**Rationale**: Existing tests already cover credential card rendering, placeholder add behavior, rotate, delete, loading, error, and secret hygiene. The least disruptive path is to replace the placeholder add test with failing add-dialog tests, then implement just enough code to satisfy them.

**Alternatives considered**:

- Only add manual browser verification. Rejected because the goal and constitution require unit tests.
- Add broad end-to-end tests. Rejected because this repo already uses Vitest and Testing Library for the settings feature, and browser verification is separately required.

## Decision: Use mock/local API behavior for browser verification when authentication is unavailable

**Rationale**: The browser requirement checks UI behavior and secret leakage. If a real backend session is unavailable, Vite mock mode or test utilities can validate the frontend flow without using real exchange credentials.

**Alternatives considered**:

- Use real Binance or Binance Testnet keys. Rejected because the task must not introduce real credentials into docs, source, browser logs, or persisted local state.
