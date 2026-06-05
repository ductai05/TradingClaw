# Frontend Worktree Workflow

Use a separate worktree when a UI task should be isolated from the current checkout or when parallel Spec Kit tasks touch distinct areas.

## Rules

- Create one worktree per UI feature or bug.
- Do not create a worktree if the current repo has unrelated uncommitted changes unless the user confirms.
- Use branch names `ui/<feature-name>`, `ux/<feature-name>`, or `fix-ui/<bug-name>`.
- Do not parallelize changes to shared design tokens, global layout, auth, routing, API client contracts, or package dependencies without coordination.
- Install dependencies only when required for that worktree.

## Create

```powershell
git status --short --branch
git worktree list
git worktree add ../TradingClaw-ui-<feature> -b ui/<feature>
Set-Location -LiteralPath ../TradingClaw-ui-<feature>
```

## Validate

```powershell
Set-Location -LiteralPath src/web
npm.cmd run lint
npm.cmd test
npm.cmd run build
```

Compare screenshots for visual changes and record browser QA evidence under `output/playwright/<feature-or-task>/`.

## Integrate

Merge through the normal branch or PR workflow after tests, build, and browser validation are complete.

## Cleanup

```powershell
git worktree remove ../TradingClaw-ui-<feature>
git branch -d ui/<feature>
```
