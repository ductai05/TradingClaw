# GOAL: Tier 2 Parallel Task — F-REPORTS-API

You are implementing ONLY `F-REPORTS-API` for TradingClaw Tier 2.

Tier 1 auth + onboarding is already complete and verified.

This task may run in parallel with other Tier 2 tasks. Avoid changing shared UI components unless absolutely required.

Recommended branch:
`tier2/reports-api`

Recommended dev server port:
`5175`

---

## Mandatory Worktree Isolation

Use the `using-git-worktrees` skill before implementation.

At the start, announce exactly:

"I'm using the using-git-worktrees skill to set up an isolated workspace."

Follow the skill strictly:

1. Detect whether this session is already inside an isolated worktree.
2. If already isolated, do not create another worktree.
3. If a native worktree tool is available, use it.
4. Only if no native worktree tool exists, use manual `git worktree`.
5. Prefer project-local `.worktrees/` if available.
6. Before using `.worktrees/`, verify it is ignored by Git.
7. If `.worktrees/` is not ignored, add it to `.gitignore` and commit that change before creating worktrees.
8. Use branch name:
   `tier2/reports-api`
9. Run project setup in the isolated workspace.
10. Run baseline quality gates before implementation:
    - `cd src/web && npm run build`
    - `cd src/web && npm test -- --passWithNoTests`
11. If baseline fails, report the failure before implementing.

If manual fallback is required, use a worktree path like:

```bash
git worktree add .worktrees/tier2-reports-api -b tier2/reports-api
```

---

## Mandatory Spec Kit Workflow

Before coding, detect available Spec Kit commands or Codex skills.

Use the full workflow in this exact order:

1. `speckit-specify`
2. `speckit-plan`
3. `speckit-tasks`
4. `speckit-analyze`
5. Fix every blocking issue reported by `speckit-analyze`
6. Re-run `speckit-analyze` until there are no blocking findings
7. `speckit-implement`
8. Run `speckit-analyze` again after implementation
9. Fix all implementation findings
10. Re-run until clean or only documented non-blocking warnings remain

If this environment exposes slash commands, use:

- `/speckit.specify`
- `/speckit.plan`
- `/speckit.tasks`
- `/speckit.analyze`
- `/speckit.implement`

If this environment exposes Codex skills, use:

- `$speckit-specify`
- `$speckit-plan`
- `$speckit-tasks`
- `$speckit-analyze`
- `$speckit-implement`

If any formal Spec Kit command is unavailable, do not skip silently. Perform an equivalent manual step and explicitly report which command was unavailable.

---

## Browser / Chrome Requirement

Use Chrome, @Browser, or the Browser tool for visual verification.

After implementation:

1. Start the frontend dev server:

```bash
cd src/web && npm run dev -- --port 5175
```

2. Open:

```text
http://localhost:5175/reports
```

3. Verify:

- Reports page renders without crash.
- PriceForecastChart uses real OHLCV/candle data when API is available.
- SentimentTimeline shows graceful empty state if no API exists.
- AnomalyDetectionPanel maps monitor alerts correctly.
- SignalHistoryTable maps bot simulations correctly.
- Period selector works.
- Loading states render.
- Error states render.
- Empty states render.
- `VITE_USE_MOCK_DATA=true` fallback works.
- Browser console has no rendering errors.

4. Capture screenshots for:

- Reports loaded with data or fallback data
- Loading state if possible
- Empty/error state if possible
- Period selector open state

---

## Scope

Replace Reports page mock-only data flow with real backend API integrations while keeping mock data as demo fallback.

---

## Current Reports Components

Inspect current files under:

`src/web/src/features/reports/`

Expected components:

- `PriceForecastChart`
- `SentimentTimeline`
- `AnomalyDetectionPanel`
- `SignalHistoryTable`
- `reports-mock-data.ts`
- `reports/types.ts`

---

## API Mapping

Use this mapping:

| Component | Current Mock Source | Real API |
|----------|---------------------|----------|
| PriceForecastChart | MOCK_FORECAST | `GET /api/v1/market-data/binance/ohlcv/{symbol}` |
| SentimentTimeline | MOCK_SENTIMENT | Graceful empty state if sentiment API unavailable |
| AnomalyDetectionPanel | MOCK_ANOMALIES | `GET /api/v1/monitor/alerts` |
| SignalHistoryTable | MOCK_SIGNALS | `GET /api/v1/bots/simulations` |

---

## Required Changes

1. Create React Query hooks under:

`src/web/src/features/reports/api/`

2. Create hooks for:

- OHLCV / candle data
- monitor alerts
- bot simulations
- sentiment placeholder / empty state

3. Replace direct mock imports in report components with hooks.

4. Add period selector:

- This Week
- Last Week
- This Month
- Custom

5. Add loading states:

- skeletons
- chart placeholders
- table placeholders

6. Add error states:

- API unavailable
- unauthorized
- malformed response
- empty data

7. Add `VITE_USE_MOCK_DATA` support:

- when `true`, use `reports-mock-data.ts`
- when `false`, use real APIs
- if real API fails gracefully, show empty/error state or fallback only if explicitly intended

8. Keep `reports-mock-data.ts` as fallback/demo data.

---

## Parallel Constraint

Do NOT redesign the full Reports visual style beyond what is needed for loading/error/empty states.

Do NOT modify:

- Bots page
- Alerts page
- Journal page
- Settings page
- Credentials flow
- LLM Settings tab

Unless a shared type or API client fix is strictly necessary.

---

## Quality Gates

Run:

```bash
cd src/web && npm run build
cd src/web && npm test -- --passWithNoTests
```

If a gate fails:

1. Fix the issue.
2. Re-run the failing gate.
3. Retry up to 3 times.
4. If still failing, stop and report the blocker.

---

## Backend Availability

If backend is running, verify real API calls through the browser.

If backend is not running or APIs are incomplete:

- Do not block implementation.
- Verify mock fallback.
- Verify graceful empty/error states.
- Document which APIs could not be verified live.

---

## Documentation Update

Update `docs/design/ui-layout.md` Appendix A/B only for Reports API integration notes:

- Real data hooks
- Period selector
- Loading states
- Empty states
- Mock fallback flag

Avoid overwriting UI Redesign documentation from other parallel branches.

---

## Exit Condition

Stop only when:

- Worktree isolation completed or existing isolated workspace detected.
- Baseline quality gates were run before implementation.
- Spec Kit workflow completed.
- `speckit-analyze` has no blocking findings.
- Reports API hooks implemented.
- Mock fallback implemented.
- Reports page verified in Chrome.
- Build passes.
- Tests pass.
- Screenshots captured.
- Report includes:
  - worktree path and branch
  - files changed
  - tests added/modified
  - build status
  - test status
  - browser verification summary
  - APIs verified live
  - APIs not verified live
  - remaining non-blocking warnings, if any