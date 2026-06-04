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

## Final Integration Verification Record

Recorded on `tier2/integration` after merging `tier2/credential-flow`, `tier2/ui-redesign`, `tier2/reports-api`, and `tier2/llm-settings`.

Validation commands run from `src/web`:

- `npm run build`: passed TypeScript compilation and Vite production build.
- `npm run lint`: passed with one pre-existing warning in `public/mockServiceWorker.js` for an unused eslint-disable directive.
- `npm test -- --passWithNoTests`: passed 86 test files and 263 tests.
- Focused checks run during integration: `credentials`, `tier2-ui-redesign`, `reports`, `llm`, `settings-page`, `App`, `bots alerts journal`, and `sidebar bottom-nav root-layout`.

Browser verification:

- Dev server command: `npm run dev -- --host 127.0.0.1 --port 5173 --strictPort`.
- Browser automation: Playwright CLI fallback, because no callable in-app Browser tool was exposed in this session.
- Visual routes verified: `/bots`, `/alerts`, `/journal`, `/reports`, `/settings?tab=profile`, `/settings?tab=credentials`, `/settings?tab=llm`, `/settings?tab=notifications`, and `/settings?tab=appearance`.
- Viewports captured: 360 px, 768 px, and 1440 px for every verified route.
- Interaction screenshots captured: Add Credential dialog and AI / LLM save-state after entering mock provider key data.
- Screenshot artifacts: 29 PNG files under `specs/015-tier2-integration/screenshots/`.
- Visual verifier: `specs/015-tier2-integration/screenshots/visual-verify.cjs` includes mocked visual-only API responses and console secret checks.
- Console secret check: no raw mock auth token, exchange key, exchange secret, or LLM provider key appeared in browser console output.
- Layout overflow check: no overflow candidates were detected by the verifier at the final AI / LLM interaction state.

Audit results:

- No unresolved merge state remained after the four merge commits.
- Stale Spec Kit pointer audit for `014-*/plan.md` in `AGENTS.md` returned no matches.
- Stale branch-local UI guidance audit returned no matches after removing `notifyCredentialAddUnavailable`.
- Secret audit matches were reviewed as placeholder documentation, DTO field names, or test fixtures. No real browser-exposed secret value was introduced.
- `LIVE_TRADING_ENABLED=false` remained present in `.env` and backend documentation.

Shared component decision:

- `src/web/src/features/settings/components/llm-usage-log.tsx` now uses the shared `DataTable`.
- `src/web/src/features/reports/components/signal-history-table.tsx` intentionally keeps local expandable row markup because the shared `DataTable` does not yet support detail rows for inline XAI explanations.
