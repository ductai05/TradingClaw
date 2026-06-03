# GOAL: Tier 2 Parallel Task — F-LLM-SETTINGS

You are implementing ONLY `F-LLM-SETTINGS` for TradingClaw Tier 2.

Tier 1 auth + onboarding is already complete and verified.

This task may run in parallel with other Tier 2 tasks. Avoid changing unrelated Settings tabs except where required to add the new AI / LLM tab.

Recommended branch:
`tier2/llm-settings`

Recommended dev server port:
`5176`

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
   `tier2/llm-settings`
9. Run project setup in the isolated workspace.
10. Run baseline quality gates before implementation:
    - `cd src/web && npm run build`
    - `cd src/web && npm test -- --passWithNoTests`
11. If baseline fails, report the failure before implementing.

If manual fallback is required, use a worktree path like:

```bash
git worktree add .worktrees/tier2-llm-settings -b tier2/llm-settings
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
cd src/web && npm run dev -- --port 5176
```

2. Open:

```text
http://localhost:5176/settings
```

3. Open the AI / LLM tab.

4. Verify:

- AI / LLM tab appears with Brain icon.
- Provider dropdown works.
- API key input uses `type="password"`.
- Model selector works.
- Temperature slider works.
- Usage limit controls work.
- Budget soft/hard sliders work.
- Usage dashboard cards render.
- Progress bar color changes by utilization level.
- Usage log table renders.
- Manual refresh button works.
- Empty/mock state works if backend APIs are not available.
- Browser console has no rendering errors.

5. Capture screenshots for:

- AI / LLM tab overview
- Provider config form
- Usage limits section
- Usage dashboard
- Usage log table

---

## Scope

Add an AI / LLM tab to Settings.

---

## Pre-Answered Decisions

Use these decisions. Do not ask again.

- LLM provider keys:
  - store through existing credential API where possible
  - use `exchange_credentials` with `exchange_name = provider name`
  - examples: `openai`, `anthropic`, `google`, `groq`, `ollama`
- Usage data:
  - use `llm_token_logs` as primary source
  - treat `api_usage_logs` as legacy or fallback
- Real-time usage updates:
  - manual refresh button
  - no polling
- Backend APIs may not be ready:
  - use mock data with TODO markers
  - show graceful empty states
- Do not create new backend Python APIs in this task.

---

## Required Changes

1. Add tab to Settings tabs array:

```ts
{ id: "llm", label: "AI / LLM", icon: Brain }
```

2. Create:

`src/web/src/features/settings/llm-api.ts`

3. Create components, preferably under:

`src/web/src/features/settings/components/`

Required components:

- `LLMProviderConfig`
- `LLMUsageLimits`
- `LLMUsageDashboard`
- `LLMUsageLog`

---

## Component Requirements

### LLMProviderConfig

Fields:

- Provider dropdown:
  - OpenAI
  - Anthropic
  - Google AI
  - Groq
  - Local / Ollama
- API key input:
  - password type
- Model selector:
  - provider-specific models
- Temperature slider:
  - 0.0 to 2.0
- Max tokens input
- Save / Update button
- Test Connection button:
  - if no backend endpoint exists, show TODO or disabled state

Use existing credential API where possible:

- `PUT /api/v1/credentials/openai`
- `PUT /api/v1/credentials/anthropic`
- etc.

If the backend exchange constraint does not allow these provider names yet:

- do not modify backend Python
- do not invent unsafe frontend behavior
- use mock/local UI state with TODO marker
- clearly report the backend constraint gap

### LLMUsageLimits

Fields:

- Limit type:
  - Per Hour
  - Per Day
  - Per Month
  - Per Year
  - Unlimited
- Budget amount input in USD
- Soft limit percentage slider
- Hard limit percentage slider
- Visual current limit summary

### LLMUsageDashboard

Show:

- Total Spent
- Remaining Budget
- Total Requests
- Total Tokens
- Budget utilization progress bar
- Cost chart if charting library already exists
- If no charting library exists, use existing chart component or simple accessible visualization

Progress bar behavior:

- green under 70%
- yellow from 70% to 90%
- red above 90%

### LLMUsageLog

Use DataTable if it exists.

If DataTable does not exist because F-UI-REDESIGN branch is separate, create a small local table component inside the LLM feature and document it as merge-compatible.

Columns:

- Timestamp
- Model
- Agent
- Prompt Tokens
- Completion Tokens
- Total Tokens
- Cost
- Request ID

Features:

- sortable if feasible
- filterable if feasible
- paginated if feasible
- graceful empty state

---

## Security Requirements

- Never log API keys.
- Never display full API keys.
- API key input must be password type.
- Do not store provider secrets in localStorage unless explicitly marked as mock-only and not used for real keys.
- Clear secret input after save.

---

## Parallel Constraint

Do NOT heavily refactor the Settings page.

Allowed Settings changes:

- add AI / LLM tab
- add tab content rendering
- import Brain icon
- add LLM components

Avoid editing:

- Credentials tab behavior
- Profile tab layout
- Notifications tab layout
- Appearance tab layout

Those belong to other parallel tasks.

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

## Documentation Update

Update `docs/design/ui-layout.md` Appendix A/B only for AI / LLM Settings components:

- LLMProviderConfig
- LLMUsageLimits
- LLMUsageDashboard
- LLMUsageLog
- mock/real data status
- backend gaps

Avoid overwriting UI Redesign documentation from other parallel branches.

---

## Exit Condition

Stop only when:

- Worktree isolation completed or existing isolated workspace detected.
- Baseline quality gates were run before implementation.
- Spec Kit workflow completed.
- `speckit-analyze` has no blocking findings.
- AI / LLM tab works.
- Provider config UI works.
- Usage limits UI works.
- Usage dashboard renders.
- Usage log renders.
- Build passes.
- Tests pass.
- Chrome visual verification completed.
- Screenshots captured.
- Report includes:
  - worktree path and branch
  - files changed
  - tests added/modified
  - build status
  - test status
  - browser verification summary
  - backend gaps
  - remaining non-blocking warnings, if any