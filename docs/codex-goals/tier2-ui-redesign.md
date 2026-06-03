# GOAL: Tier 2 Parallel Task — F-UI-REDESIGN

You are implementing ONLY `F-UI-REDESIGN` for TradingClaw Tier 2.

Tier 1 auth + onboarding is already complete and verified.

This task may run in parallel with other Tier 2 tasks, so minimize conflicts with Reports API, LLM Settings, and Credential Flow.

Recommended branch:
`tier2/ui-redesign`

Recommended dev server port:
`5174`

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
   `tier2/ui-redesign`
9. Run project setup in the isolated workspace.
10. Run baseline quality gates before implementation:
    - `cd src/web && npm run build`
    - `cd src/web && npm test -- --passWithNoTests`
11. If baseline fails, report the failure before implementing.

If manual fallback is required, use a worktree path like:

```bash
git worktree add .worktrees/tier2-ui-redesign -b tier2/ui-redesign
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
cd src/web && npm run dev -- --port 5174
```

2. Open:

```text
http://localhost:5174
```

3. Navigate to:

- `/bots`
- `/alerts`
- `/journal`
- `/settings`

4. Verify:

- Responsive layout works.
- No broken elements.
- No console rendering errors.
- Hover states work.
- Dropdowns work.
- Dialogs work where applicable.
- Grid/list toggle works.
- Filters work.
- Pagination or infinite scroll works on Alerts.

5. Capture browser screenshots for:

- Bots grid view
- Bots list view
- Alerts page
- Journal page
- Settings Profile tab
- Settings Notifications tab
- Settings Appearance tab

---

## Scope

Redesign these pages according to:

`docs/design/ui-layout.md`

Relevant sections:

- Section 3: Bots
- Section 4: Alerts
- Section 5: Journal
- Section 7: Settings

---

## Important Parallel Constraint

Do NOT implement the AI / LLM tab here. That belongs to `F-LLM-SETTINGS`.

Do NOT implement the Add Credential dialog here. That belongs to `F-CREDENTIAL-FLOW`.

You may polish the existing Credentials tab container/card layout, but avoid changing credential API behavior.

Do NOT replace Reports mock data here. That belongs to `F-REPORTS-API`.

---

## Required Shared Components

Create shared components first, preferably under a shared UI/features location already used by the project:

- `FilterBar`
- `StatusBadge`
- `ViewModeToggle`
- `DataTable`
- `CardSkeleton`

Before creating new files, inspect existing components to avoid duplication.

---

## Bots Page Requirements

Modify Bots page only as needed.

Add:

- FilterBar with:
  - Status
  - Strategy
  - Symbol
  - Search
- ViewModeToggle:
  - Grid
  - List
- Polished BotCard:
  - glass surface
  - status badge
  - PnL display
  - hover effects
- Responsive grid:
  - mobile: 1 column
  - tablet: 2 columns
  - desktop: up to 4 columns

---

## Alerts Page Requirements

Add:

- AlertStatsBar:
  - total count
  - unread count
  - critical count
- FilterBar:
  - Type
  - Severity
  - Symbol
  - Date
- Severity color-coded alert cards:
  - critical = red
  - warning = amber
  - info = blue
- Bulk actions:
  - dismiss all
  - acknowledge all
- Pagination or infinite scroll

---

## Journal Page Requirements

Add:

- Calendar sidebar with marked entry dates
- Journal entry form:
  - date
  - symbol
  - type
  - entry price
  - exit price
  - PnL
  - notes
  - tags
- Entry list view with search/filter
- AI Tutor feedback panel per entry
- Keep localStorage if no backend journal API exists

---

## Settings Page Polish Requirements

Polish existing tabs only:

- Profile tab:
  - better form layout
  - glass card sections
- Credentials tab:
  - visual polish only
  - do not implement Add Credential dialog unless it already exists from another branch
- Notifications tab:
  - cleaner toggles and grouped sections
- Appearance tab:
  - live theme preview
  - polished theme controls

Do NOT add the AI / LLM tab in this prompt.

---

## Quality Gates

Run after implementation:

```bash
cd src/web && npm run build
cd src/web && npm test -- --passWithNoTests
```

Also run build after each page sub-phase if the changes are large:

```bash
cd src/web && npm run build
```

If a gate fails:

1. Fix the issue.
2. Re-run the failing gate.
3. Retry up to 3 times.
4. If still failing, stop and report the blocker.

---

## Documentation Update

Update `docs/design/ui-layout.md` Appendix A/B with only the implemented UI Redesign components:

- FilterBar
- StatusBadge
- ViewModeToggle
- DataTable
- CardSkeleton
- Bots updates
- Alerts updates
- Journal updates
- Settings polish updates

Avoid overwriting documentation changes from other parallel branches.

---

## Exit Condition

Stop only when:

- Worktree isolation completed or existing isolated workspace detected.
- Baseline quality gates were run before implementation.
- Spec Kit workflow completed.
- `speckit-analyze` has no blocking findings.
- Bots page verified in Chrome.
- Alerts page verified in Chrome.
- Journal page verified in Chrome.
- Settings page verified in Chrome.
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
  - remaining non-blocking warnings, if any