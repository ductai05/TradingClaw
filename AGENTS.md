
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

## Frontend/UI/UX Agent Workflow

- Reuse existing components, hooks, API clients, routes, and design tokens before creating new ones.
- Treat `src/web/components.json`, `src/web/src/index.css`, `src/web/src/components/ui`, and shared components as the frontend design system source.
- Keep styling in Tailwind utilities and existing CSS variables; add or change tokens only when the UI need is cross-cutting.
- Use semantic HTML, preserve keyboard navigation, and maintain visible focus states for all interactive controls.
- Every changed UI path must handle loading, empty, error, disabled, optimistic, and success states where applicable.
- Validate responsive behavior at mobile, tablet, desktop, and wide widths; prevent overflow, layout shift, broken z-index, and clipped dialogs, popovers, or charts.
- Run the relevant `src/web` command before finishing: `npm.cmd run lint`, `npm.cmd test`, and `npm.cmd run build` when the blast radius warrants it.
- Use Browser or Chrome validation for changed flows when a route can be run locally; check console and network errors and capture screenshots when visual behavior changed.
- Do not log secrets, tokens, credentials, cookies, auth sessions, sensitive profile data, or raw API payloads.
- Do not store secrets in `localStorage` or `sessionStorage`; storage is limited to project-approved browser-safe UI state.
- Keep React work efficient: avoid unnecessary dependencies, unstable effects, repeated network calls, and needless rerenders in chart or workspace surfaces.
- Avoid unrelated file churn, generated noise, lockfile changes, and broad refactors unless the task explicitly requires them.

## Validation

Before finishing implementation, run the relevant tests and summarize:

- files changed
- docs updated
- tests added
- demo added
- commands used for validation

<!-- SPECKIT START -->
For additional context about technologies to be used, project structure,
shell commands, and other important information, read the current plan
<!-- SPECKIT END -->
