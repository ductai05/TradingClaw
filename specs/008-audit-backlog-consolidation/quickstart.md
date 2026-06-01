# Quickstart: Audit Backlog Consolidation

This quickstart is for maintainers running or reviewing the audit. It does not start the backend, change configuration, or place trades.

## 1. Confirm Feature Context

```powershell
git branch --show-current
Get-Content .specify/feature.json
Get-Content specs/008-audit-backlog-consolidation/spec.md
Get-Content specs/008-audit-backlog-consolidation/plan.md
```

Expected:

- Current branch is `008-audit-backlog-consolidation`.
- `.specify/feature.json` points to `specs/008-audit-backlog-consolidation`.

## 2. Inventory Spec 004 Targets

```powershell
Select-String -LiteralPath specs/004-market-data-websocket/tasks.md -Pattern '^- \[ \] T\d{3}|^- \[x\] T\d{3}' -Context 0,4
rg --files src/apps
rg --files docs/backend
```

Use this to verify every task T001 through T035 against current files.

## 3. Check Superseded VNDirect State

```powershell
rg -n "VNDIRECT|vndirect|VNDirectClient|provider_retired|retired provider" src/apps .env.example docs/backend
Test-Path -LiteralPath src/apps/external/vndirect_client.py
```

Expected:

- Active VNDirect connector file is absent.
- Any active VNDirect references are negative rejection tests or explicit retirement documentation.
- T007 and T009 can be marked checked only with supersession notes.

## 4. Scan Future Items

```powershell
rg -n "Future|Planned|Out of scope|out of scope|TODO|Deferred|planned|future" docs/backend
```

Catalog every relevant item under `docs/backend/`. Exclude `docs/backend-legacy/` unless a backlog item explicitly needs historical context.

## 5. Verify Trading Safety And Secret Hygiene

```powershell
rg -n "LIVE_TRADING_ENABLED" src/apps/core/config.py .env.example docs/backend
rg -n "api_key|secret_key|JWT|Fernet|credential|token" specs/008-audit-backlog-consolidation specs/backlog-audit.md
```

Expected:

- `LIVE_TRADING_ENABLED=false` remains the documented and configured default.
- Audit artifacts do not include raw secret values. Generic field names are acceptable.

## 6. Review Changed Scope

```powershell
git diff --name-only
git diff --check
```

Expected changed files are limited to:

- `AGENTS.md`
- `.specify/feature.json` if not already pointing to feature 008
- `specs/008-audit-backlog-consolidation/*`
- `specs/004-market-data-websocket/tasks.md`
- `specs/backlog-audit.md`

No files under `src/apps/`, `src/db/`, frontend code, or secret configuration should be modified.

## 7. Optional Existing Tests

If a checkbox depends on runtime behavior instead of file existence, run the relevant existing test path. Examples:

```powershell
python -m pytest src/apps/tests/external/test_binance_client.py -v
python -m pytest src/apps/tests/services/test_market_data_service.py -v
python -m pytest src/apps/tests/api/test_market_data_routes.py -v
python -m pytest src/apps/tests/services/test_websocket_manager.py -v
python -m pytest src/apps/tests/security/test_secret_hygiene.py -v
```

Do not add new tests for this audit-only feature unless runtime code is introduced, which would violate the scope.
