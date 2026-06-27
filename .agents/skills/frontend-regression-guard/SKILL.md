---
name: frontend-regression-guard
description: Use before finishing frontend work to guard against low-quality React UI changes, failed checks, unrelated churn, new dependencies, secrets, console errors, build failures, or missing browser validation.
---

# Frontend Regression Guard

## Purpose

Prevent frontend changes from finishing with broken checks, visual regressions, security leaks, dependency drift, or unrelated file churn.

## Required Checks

From `src/web`, run the relevant subset and broaden for shared changes:

```powershell
npm.cmd run lint
npm.cmd test
npm.cmd run build
```

If a change affects routing, auth, API clients, layout shell, shared components, charting, or package configuration, run all three.

## Static Review

Check:

- Changed files are limited to the requested scope.
- No new dependency or lockfile change exists unless justified.
- No generated artifacts are included unless requested.
- No `.env*` file was read, printed, or edited except approved examples.
- No secrets, tokens, cookies, credentials, service role keys, JWTs, raw auth payloads, or sensitive profile data are logged or stored.
- Runtime config still comes from `VITE_*` values.
- API calls use the shared API client.
- WebSocket usage stays in the shared WebSocket client.

Useful scans:

```powershell
rg -n "SUPABASE_SERVICE_ROLE_KEY|service_role|Authorization: Bearer|console\.(log|debug|info|warn|error).*token|console\.(log|debug|info|warn|error).*session" src/web/src src/web/.env.example
rg -n "(^|[^A-Za-z])fetch\(|axios\.create\(" src/web/src --glob "!src/web/src/lib/api-client.ts"
rg -n "new WebSocket|WebSocket\(" src/web/src --glob "!src/web/src/lib/websocket-client.ts"
```

## Browser Guard

For visible UI changes, validate changed flows in Browser or Chrome:

- 375px, 768px, 1024px, and 1440px
- Keyboard navigation and visible focus
- Dialogs, popovers, menus, sheets, tooltips
- Loading, empty, error, disabled, and success states
- Console errors and failed network requests
- Chart drag, zoom, pan, and tooltip behavior when applicable

## Final Report

State commands run, pass or fail status, browser validation, screenshots, changed files, risks, and any checks intentionally skipped with reasons.
