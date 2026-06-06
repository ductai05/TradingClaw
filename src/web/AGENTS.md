# Frontend Workspace Instructions

This directory is the Vite React frontend for TradingClaw. Apply these rules to changes under `src/web`.

## Sources To Read First

- `package.json`
- `README.md`
- `components.json`
- `src/index.css`
- Relevant files under `src/components/ui`, `src/components/shared`, `src/features`, `src/layouts`, `src/lib`, and `src/test`
- The active feature spec under the path in `../../.specify/feature.json` when the task is Spec Kit driven

## Implementation Rules

- Put application code under `src/web/src`.
- Reuse shadcn/ui, Radix UI, lucide icons, shared components, hooks, and API helpers before creating new primitives.
- Route all HTTP calls through the shared API client and all market sockets through the shared WebSocket client.
- Read runtime configuration only from `VITE_*` values.
- Do not log tokens, sessions, cookies, credentials, raw auth payloads, or sensitive profile data.
- Do not put secrets in `localStorage` or `sessionStorage`; only store browser-safe UI state that the architecture already permits.
- Use Tailwind utilities and existing CSS variables from `src/index.css`; add new tokens only for cross-cutting design needs.
- Preserve semantic HTML, accessible names, keyboard navigation, visible focus states, and reduced-motion behavior.
- Cover loading, empty, error, disabled, optimistic, and success states when changing async UI.
- Validate mobile 375px, tablet 768px, desktop 1024px, and wide 1440px layouts when visual behavior changes.
- Check dialogs, popovers, sheets, menus, tooltips, chart interactions, overflow, z-index, and layout shift.
- Avoid unrelated churn, generated artifacts, dependency changes, and lockfile edits unless the task explicitly requires them.

## Validation Commands

Use `npm.cmd` in PowerShell because `npm.ps1` can be blocked by local execution policy.

```powershell
Set-Location -LiteralPath "D:\Y3S2\[SE4AI]_TradingClaw\src\web"
npm.cmd run lint
npm.cmd test
npm.cmd run build
```

For narrow changes, run the smallest relevant Vitest target first, then broaden to the commands above when shared behavior, routing, auth, API clients, or layout shells are touched.

## Browser QA

When a route can run locally, start the frontend with:

```powershell
Set-Location -LiteralPath "D:\Y3S2\[SE4AI]_TradingClaw\src\web"
npm.cmd run dev
```

Then use Browser or Chrome validation to inspect the changed flow at 375px, 768px, 1024px, and 1440px. Check console errors, failed network requests, keyboard navigation, visible focus, loading/error/empty states, dialogs/popovers, and screenshots when visual output changed.
