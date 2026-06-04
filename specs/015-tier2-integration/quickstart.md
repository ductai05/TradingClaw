# Quickstart: Tier 2 Integration

## Prerequisites

- Current branch: `015-tier2-integration`
- Source branches available:
  - `tier2/credential-flow`
  - `tier2/ui-redesign`
  - `tier2/reports-api`
  - `tier2/llm-settings`
- Frontend dependencies installed under `src/web`

## Merge Sequence

Run each merge separately and resolve conflicts before continuing.

```powershell
Set-Location -LiteralPath 'D:\Y3S2\[SE4AI]_TradingClaw'
git status --short
git merge --no-ff tier2/credential-flow
git merge --no-ff tier2/ui-redesign
git merge --no-ff tier2/reports-api
git merge --no-ff tier2/llm-settings
```

If a merge conflicts, resolve only the current merge, run focused tests, then continue to the next branch.

## Required Conflict Resolutions

- `.specify/feature.json`: keep `specs/015-tier2-integration`.
- `AGENTS.md`: keep `specs/015-tier2-integration/plan.md`.
- `docs/design/ui-layout.md`: consolidate Appendix A/B once for all Tier 2 implemented and missing components.
- `src/web/src/features/settings/components/credentials-settings-tab.tsx`: keep Credential Flow behavior and UI Redesign polish.
- `src/web/src/features/settings/settings-page.tsx`: keep UI Redesign shell and query-param logic, add AI / LLM tab.
- `src/web/src/features/settings/settings-page.test.tsx`: keep redesigned Settings coverage, add AI / LLM reachability, remove no-AI branch-local expectation.

## Build and Test Verification

Run after all merges:

```powershell
Set-Location -LiteralPath 'D:\Y3S2\[SE4AI]_TradingClaw\src\web'
npm test -- --passWithNoTests
npm run build
```

Run focused tests during conflict resolution:

```powershell
Set-Location -LiteralPath 'D:\Y3S2\[SE4AI]_TradingClaw\src\web'
npm test -- settings-page -- --passWithNoTests
npm test -- credentials -- --passWithNoTests
npm test -- llm -- --passWithNoTests
npm test -- reports -- --passWithNoTests
npm test -- tier2-ui-redesign -- --passWithNoTests
```

## Browser Verification

Start the dev server:

```powershell
Set-Location -LiteralPath 'D:\Y3S2\[SE4AI]_TradingClaw\src\web'
npm run dev
```

Verify these paths:

- `/bots`
- `/alerts`
- `/journal`
- `/reports`
- `/settings`
- `/settings?tab=profile`
- `/settings?tab=credentials`
- `/settings?tab=llm`
- `/settings?tab=notifications`
- `/settings?tab=appearance`
- `/profile`

Capture screenshots for:

- Bots
- Alerts
- Journal
- Reports
- Settings Profile
- Settings Credentials
- Settings AI / LLM
- Settings Notifications
- Settings Appearance

Viewport checks:

- 360 px width
- 768 px width
- Desktop width

## Audit Commands

```powershell
Set-Location -LiteralPath 'D:\Y3S2\[SE4AI]_TradingClaw'
git status --short
rg -n "014-(credential-flow|tier2-ui-redesign|reports-api|llm-settings)/plan\.md" AGENTS.md
rg -n "notifyCredentialAddUnavailable|AI / LLM.*absent|LLM.*absent|Add Credential still uses the existing unavailable-flow toast" src/web/src docs/design/ui-layout.md
rg -n "sk_live|sk-[A-Za-z0-9]|SUPABASE_SERVICE|JWT_SECRET|FERNET|api[_-]?key.*[=:]" src/web/src docs specs
```

Interpretation:

- `git status --short` should show only intentional integration changes.
- The stale-plan-pointer search should return no results in `AGENTS.md`.
- The unavailable/add-credential/no-LLM search should return no final product assertions.
- The secret search may return placeholder text. Investigate every match before declaring the audit clean.

## Completion Criteria

- All four source branches merged.
- No unresolved merge conflicts.
- Required tests and build pass.
- Browser verification completed for required routes and tabs.
- Design appendix consolidated.
- No stale Spec Kit metadata.
- No raw secrets or auth tokens introduced.
- `LIVE_TRADING_ENABLED=false` remains the default.
