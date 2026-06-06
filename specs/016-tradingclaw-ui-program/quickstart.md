# Quickstart: Planning and Future Validation

This quickstart documents planning validation and future implementation checks. It does not implement product code.

## Planning Validation Completed

Run from repository root:

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File scripts/codex/codex-preflight.ps1
powershell.exe -NoProfile -ExecutionPolicy Bypass -File scripts/codex/changed-files.ps1
powershell.exe -NoProfile -ExecutionPolicy Bypass -File scripts/codex/codex-frontend-check.ps1
```

Expected baseline:

- Preflight completes.
- Changed files are clean before planning edits.
- Frontend lint, tests, and build pass.

## Browser Audit Baseline

Run frontend in mock mode:

```powershell
Set-Location -LiteralPath "D:\Y3S2\[SE4AI]_TradingClaw\src\web"
npm.cmd run dev -- --mode mock --host 127.0.0.1
```

Inspect:

- `http://127.0.0.1:5173/login`
- `http://127.0.0.1:5173/register`

Planning screenshots were captured under:

```text
output/playwright/tradingclaw-ui-program/
```

## Future Phase Validation

For every frontend implementation phase:

```powershell
Set-Location -LiteralPath "D:\Y3S2\[SE4AI]_TradingClaw\src\web"
npm.cmd run lint
npm.cmd test
npm.cmd run build
```

Run Browser or fallback Playwright QA at:

- 375px
- 768px
- 1024px
- 1440px

Check:

- Console errors and warnings.
- Failed network requests.
- Keyboard navigation and visible focus.
- Loading, empty, unavailable, stale, unauthorized, error, disabled, success, and retry states.
- Dialogs, dropdowns, popovers, sheets, tooltips, menus, and chart interactions.
- Text overflow, clipped content, z-index, layout shift, and responsive grid behavior.

## Future Backend Validation

For backend phases only after approval:

```powershell
python -m pytest src/apps/tests/ -v
python -m pytest src/apps/tests/security/test_secret_hygiene.py -v
```

HTTP features must also validate FastAPI OpenAPI request models, response models, error responses, and auth requirements.

## Safety Checks

Run from repository root before completing implementation phases:

```powershell
rg -n "SUPABASE_SERVICE_ROLE_KEY|service_role|Authorization: Bearer|console\.(log|debug|info|warn|error).*token|console\.(log|debug|info|warn|error).*session" src/web/src src/web/.env.example
rg -n "(^|[^A-Za-z])fetch\(|axios\.create\(" src/web/src --glob "!src/web/src/lib/api-client.ts"
rg -n "new WebSocket|WebSocket\(" src/web/src --glob "!src/web/src/lib/websocket-client.ts"
git diff --name-only -- src/db
```

Expected:

- No product-secret logging.
- No ad hoc frontend API client.
- No raw WebSocket instances outside shared client.
- No database changes unless the approved phase explicitly includes migration work.
