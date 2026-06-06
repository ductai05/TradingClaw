---
name: speckit-frontend-workflow
description: Use when running a Spec Kit driven frontend, UI, UX, redesign, browser QA, or React implementation workflow before or during TradingClaw frontend work.
---

# Spec Kit Frontend Workflow

## Purpose

Run the complete Spec Kit UI workflow before implementation, then connect tasks to frontend validation and browser QA.

## Flow

Use this order unless the user explicitly scopes a smaller step:

1. `/speckit.specify`
2. `/speckit.clarify`
3. `/speckit.plan`
4. `/speckit.tasks`
5. `/speckit.analyze`
6. Fix issues found by analyze in spec, plan, or tasks.
7. `/speckit.implement`
8. Typecheck, lint, test, and build.
9. Browser visual QA.
10. Final report.

## Frontend Additions To Specs

Ensure the spec includes:

- Target routes, components, and user workflows
- User stories and acceptance criteria
- UI state matrix
- Accessibility requirements
- Responsive requirements at 375px, 768px, 1024px, and 1440px
- Performance expectations
- Security and privacy constraints for tokens, credentials, sessions, and storage
- Non-goals

## Planning Rules

- Read `AGENTS.md`, `src/web/AGENTS.md`, `src/web/package.json`, `src/web/README.md`, and the active spec path in `.specify/feature.json`.
- Discover existing components and API clients before creating tasks.
- Keep product UI work under `src/web/src`.
- Avoid parallel tasks that modify shared tokens, shell layout, auth, routing, API client contracts, or package dependencies without coordination.

## Implementation Gate

Do not implement until analyze findings are either fixed or explicitly accepted as risks. Implement only approved tasks, then update tests and docs as needed.

## Final Validation

Run the relevant commands from `src/web`:

```powershell
npm.cmd run lint
npm.cmd test
npm.cmd run build
```

Use Browser QA for visible UI changes and report screenshots when captured.
