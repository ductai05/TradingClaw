# Frontend/UI Codex Workflow

This workflow prepares TradingClaw frontend work for future Codex sessions. It is a process document, not a product feature spec.

## A. Intake

Capture these before code changes:

- User goal
- Target page, route, component, or workflow
- Existing screenshots, browser route, or design links
- Figma file or frame if available
- Acceptance criteria
- Non-goals
- Data, auth, privacy, and runtime configuration constraints
- Whether live backend, mock mode, or unit-test fixtures should be used

## B. Spec Kit Flow

Use this order for substantial UI or UX work:

1. `/speckit.specify` creates the product-level UI/UX spec.
2. `/speckit.clarify` resolves ambiguity that changes behavior, scope, or tests.
3. `/speckit.plan` creates the technical plan.
4. `/speckit.tasks` creates implementation tasks.
5. `/speckit.analyze` detects gaps across spec, plan, and tasks.
6. Fix spec, plan, and task issues found by analyze.
7. `/speckit.implement` implements only approved tasks.

Current active Spec Kit path is read from:

```text
.specify/feature.json
```

If the active feature has no `plan.md` or `tasks.md`, report that explicitly and do not infer missing plan details.

## C. Frontend Implementation Flow

Before editing:

- Read `AGENTS.md` and `src/web/AGENTS.md`.
- Read `src/web/package.json`, `src/web/README.md`, `src/web/components.json`, and `src/web/src/index.css`.
- Discover existing components in `src/web/src/components/ui`, `src/web/src/components/shared`, feature folders, layouts, hooks, and `src/web/src/lib`.
- Identify runtime config needs from `VITE_*` values without reading secret values.
- Identify tests near the changed surface.

Implement the smallest vertical slice:

- Reuse existing components and tokens.
- Keep frontend code under `src/web/src`.
- Route HTTP through the shared API client.
- Route market streams through the shared WebSocket client.
- Add or update tests next to the changed behavior.
- Preserve loading, empty, error, disabled, optimistic, success, stale, and unauthorized states where applicable.

## D. Browser QA Checklist

For visible UI changes, run local browser QA:

- Mobile 375px
- Tablet 768px
- Desktop 1024px
- Wide 1440px
- Keyboard navigation
- Visible focus states
- Dialogs, sheets, popovers, menus, command palette, and tooltips
- Loading, error, empty, disabled, and success states
- Console errors
- Failed network requests
- Visual overflow
- Layout shift
- Chart drag, zoom, pan, resize, and tooltip behavior when chart UI is touched

Capture screenshots under `output/playwright/<feature-or-task>/` or another repo-local output directory when visual output changed.

## E. Worktree Workflow

Use one worktree per UI feature when the current checkout is busy or when work can be isolated.

Branch naming:

- `ui/<feature-name>`
- `ux/<feature-name>`
- `fix-ui/<bug-name>`

Commands:

```powershell
git status --short --branch
git worktree list
git worktree add ../TradingClaw-ui-<feature> -b ui/<feature>
Set-Location -LiteralPath ../TradingClaw-ui-<feature>
Set-Location -LiteralPath src/web
npm.cmd install
npm.cmd run lint
npm.cmd test
npm.cmd run build
```

Only install dependencies when the worktree does not already have `node_modules` or when dependency state is stale.

Cleanup after merge:

```powershell
git worktree remove ../TradingClaw-ui-<feature>
git branch -d ui/<feature>
```

Use separate worktrees for parallel Spec Kit tasks only when they touch distinct areas. Do not parallelize tasks that modify shared design tokens, global layout, auth, routing, API client contracts, or package dependencies without coordination.

## F. MCP And Design Tools

Current safe posture:

- Browser and Chrome plugins are enabled.
- Computer Use is enabled for Windows app automation, but Browser is preferred for browser QA.
- Figma plugin is enabled in config, but Figma MCP tools must be verified with tool discovery before use.
- Do not add third-party MCP servers or plugins without explicit approval and source review.
- Prefer official Figma MCP or the installed Figma plugin when available.

Figma fallback:

- If Figma tools are unavailable, create markdown wireframes, token notes, component mapping, and implementation notes.
- If tools become available, inspect selected frames first and map Figma components to repo components before implementation.

## G. Hook Fallback

Codex reports hooks as a stable feature, but local placement/schema for user hooks was not confirmed during bootstrap. Until that is resolved, use manual scripts:

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File scripts/codex/codex-preflight.ps1
powershell.exe -NoProfile -ExecutionPolicy Bypass -File scripts/codex/codex-frontend-check.ps1
powershell.exe -NoProfile -ExecutionPolicy Bypass -File scripts/codex/changed-files.ps1
```

These scripts do not auto-approve actions and do not upload code, screenshots, logs, or secrets.

## H. Final Report Template

Use this structure:

- Summary
- Files changed
- Specs and tasks used
- UX decisions
- Commands run
- Browser validation
- Screenshots
- Accessibility notes
- Risks and limitations
- Next recommended tasks
