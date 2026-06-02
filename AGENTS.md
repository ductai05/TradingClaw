<!-- SPECKIT START -->
For additional context about technologies to be used, project structure,
shell commands, and other important information, read the current plan:
specs/011-frontend-polish-and-api-integration/implementation_plan.md
<!-- SPECKIT END -->

## Source of Truth

Before planning or implementing backend work, always read:

- `docs/backend/README.md`
- `docs/backend/getting-started.md`
- `docs/backend/architecture/overview.md`
- `docs/backend/api/endpoints.md`
- `docs/backend/services/auth-iam.md`
- `docs/backend/deployment/environment-variables.md`
- `docs/backend/testing/testing-strategy.md`
- `docs/backend/testing/demo-guide.md`

Legacy backend documentation is archived under:

- `docs/backend-legacy/`

Do not use legacy docs as implementation source unless explicitly asked. Legacy docs are for historical reference only.

## Backend Implementation Rules

- Backend code must be implemented under `src/apps`.
- Database migrations or SQL files must go under `src/db`.
- Do not recreate the old `backend/app` structure.
- Do not use `backend/migrations`.
- Do not hardcode API keys, secret keys, JWT secrets, Fernet keys, or exchange credentials.
- Do not expose raw API secrets in API responses.
- Real trading must be disabled by default.
- `LIVE_TRADING_ENABLED=false` is the default.
- Use dry-run or paper-trading mode before any live execution logic.
- Every backend feature must include:
  - unit tests
  - documentation updates under `docs/backend`
  - a demo or minimal runnable example

## Frontend Implementation Rules

- Frontend application code must be implemented under `src/web/src`.
- Do not hardcode Supabase keys, API URLs, WebSocket URLs, or browser-exposed secrets.
- Frontend runtime configuration must come from `VITE_*` environment variables.
- Auth tokens must not be logged to console in production builds.
- Use the established shadcn/ui, Radix UI, and TailwindCSS component stack.
- All frontend API calls must go through the shared API client with proper error handling and loading states.

## Validation

Before finishing implementation, run the relevant tests and summarize:

- files changed
- docs updated
- tests added
- demo added
- commands used for validation
