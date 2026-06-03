# GOAL: Tier 2 Parallel Task — F-CREDENTIAL-FLOW

You are implementing ONLY `F-CREDENTIAL-FLOW` for TradingClaw Tier 2.

Tier 1 auth + onboarding is already complete and verified.

This task may run in parallel with other Tier 2 tasks, so minimize file conflicts and only touch files required for the credential flow.

Recommended branch:
`tier2/credential-flow`

Recommended dev server port:
`5173`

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
   `tier2/credential-flow`
9. Run project setup in the isolated workspace.
10. Run baseline quality gates before implementation:
    - `cd src/web && npm run build`
    - `cd src/web && npm test -- --passWithNoTests`
11. If baseline fails, report the failure before implementing.

If manual fallback is required, use a worktree path like:

```bash
git worktree add .worktrees/tier2-credential-flow -b tier2/credential-flow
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
cd src/web && npm run dev -- --port 5173
```

2. Open:

```text
http://localhost:5173/settings
```

3. Navigate to Settings → Credentials.

4. Verify:

- Add Credential dialog opens.
- Binance / Binance Testnet dropdown works.
- API Key field works.
- Secret Key field uses `type="password"`.
- Optional label field works.
- Submit calls the credential API.
- Success and error toasts appear.
- Credential card appears after success.
- Edit / rotate flow works.
- Delete confirmation dialog works.
- Browser console has no secret leakage.

5. Capture browser screenshots for:

- Empty credentials state
- Add Credential dialog
- Credential card list
- Delete confirmation dialog

---

## Scope

Create the Add Credential workflow in Settings → Credentials.

---

## Required Changes

Create:

- `src/web/src/features/settings/components/add-credential-dialog.tsx`

Modify:

- `src/web/src/features/settings/components/credentials-settings-tab.tsx`
- `src/web/src/features/settings/use-credentials.ts`

Use existing API functions from:

- `src/web/src/features/settings/credentials-api.ts`

Expected existing functions:

- `rotateCredential()`
- `listCredentials()`
- `deleteCredential()`

---

## Functional Requirements

### AddCredentialDialog

Create a shadcn/ui Dialog with:

- Exchange selector:
  - Binance
  - Binance Testnet
- API Key input:
  - text
  - required
- Secret Key input:
  - password
  - required
- Key Label input:
  - optional
- Submit button:
  - calls `rotateCredential()`
- Cancel button
- Loading state during submit
- Toast success/error

### Credential Card Redesign

Credential cards must show:

- Exchange name
- Optional label
- Masked API key
- Status badge
- Created / updated date if available
- Edit button
- Delete button

Use:

- glass surface
- subtle border
- hover state
- Lucide icons
- TailwindCSS
- shadcn/ui components

### Delete Confirmation

Before calling `deleteCredential()`:

- open confirmation dialog
- show exchange name
- require explicit confirmation
- show success/error toast

---

## Security Requirements

- Never log API keys or secret keys.
- Never display full secret key.
- Do not store secret key in persistent frontend state after submit.
- Clear form values after submit or dialog close.
- Secret field must use `type="password"`.
- Do not add secrets to URL, query params, localStorage, sessionStorage, or debug output.

---

## Quality Gates

After implementation, run:

```bash
cd src/web && npm run build
cd src/web && npm test -- --passWithNoTests
```

Both must pass.

If a gate fails:

1. Fix the issue.
2. Re-run the failing gate.
3. Retry up to 3 times.
4. If still failing, stop and report the blocker.

---

## Files To Avoid

Because this task may run in parallel, avoid modifying:

- Reports page files
- Bots page files
- Alerts page files
- Journal page files
- LLM settings files unless absolutely required

---

## Documentation Update

Update `docs/design/ui-layout.md` Appendix A/B only for credential-related implemented components.

Do not overwrite unrelated UI Redesign documentation.

---

## Exit Condition

Stop only when:

- Worktree isolation completed or existing isolated workspace detected.
- Baseline quality gates were run before implementation.
- Spec Kit workflow completed.
- `speckit-analyze` has no blocking findings.
- Add/Edit/Delete credential flow works.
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
  - remaining non-blocking warnings, if any