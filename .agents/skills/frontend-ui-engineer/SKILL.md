---
name: frontend-ui-engineer
description: Use when implementing or reviewing React TypeScript UI changes in TradingClaw, especially work under src/web involving components, routes, forms, auth UI, charts, responsive layout, accessibility, visual states, or frontend tests.
---

# Frontend UI Engineer

## Purpose

Implement React and TypeScript UI changes with design-system consistency, accessible behavior, responsive layout, and focused tests.

## Required Audit

Before editing, read:

- `AGENTS.md`
- `src/web/AGENTS.md`
- `src/web/package.json`
- `src/web/README.md`
- `src/web/components.json`
- `src/web/src/index.css`
- Existing files near the target route, component, hook, API client, and tests
- The active Spec Kit files when `.specify/feature.json` points to a frontend feature

## Component Discovery

Search before creating:

```powershell
rg --files src/web/src/components src/web/src/features src/web/src/layouts
rg -n "function .*|const .* =" src/web/src/components src/web/src/features
```

Prefer `src/web/src/components/ui` for primitives, `components/shared` for cross-feature UI, and feature-local components only when the behavior is domain-specific.

## UI State Checklist

Cover the states users can actually hit:

- Loading and pending
- Empty or unavailable data
- Error, unauthorized, retry, and validation failure
- Disabled and permission-limited controls
- Optimistic and persisted success when mutations exist
- Stale data when backend state can change

## Accessibility Checklist

- Use semantic elements before ARIA.
- Give icon-only controls accessible names and tooltips where useful.
- Preserve tab order, keyboard operation, visible focus, dialog focus trap, and escape behavior.
- Keep errors associated with fields and status updates perceivable.
- Respect `prefers-reduced-motion`.

## Responsive Checklist

Validate at 375px, 768px, 1024px, and 1440px. Check overflow, clipping, z-index, sticky headers, dialogs, sheets, popovers, chart interaction areas, and mobile navigation.

## Test Checklist

- Add or update Vitest and Testing Library tests near the changed surface.
- Mock the shared API client, Supabase, and WebSocket clients. Do not make real network calls.
- Run the smallest relevant test first, then broaden to lint, test, and build when shared behavior changed.

## Final Report

Report:

- Files changed
- Specs or tasks used
- UX decisions
- Commands run and results
- Browser validation and screenshots
- Accessibility notes
- Risks or follow-up work
