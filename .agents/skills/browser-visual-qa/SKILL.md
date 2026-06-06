---
name: browser-visual-qa
description: Use when validating local frontend UI changes with Browser, Chrome, Playwright, screenshots, console checks, network checks, responsive viewports, keyboard navigation, dialogs, popovers, charts, or visual regressions.
---

# Browser Visual QA

## Purpose

Validate changed UI in a real browser so visual, interaction, accessibility, console, and network failures are caught before final reporting.

## Start The App

Use the repo package manager and avoid dependency installs unless explicitly needed.

```powershell
Set-Location -LiteralPath "D:\Y3S2\[SE4AI]_TradingClaw\src\web"
npm.cmd run dev
```

Default Vite URL is `http://127.0.0.1:5173`.

## Browser Selection

- Prefer Browser for local app QA.
- Use Chrome only when existing Chrome profile state, extensions, or user login state is required.
- Use Computer Use only for non-browser Windows UI needs.
- Do not inspect cookies, local storage, passwords, or session stores unless the user explicitly authorizes a narrow diagnostic.

## Viewports

Test changed routes or components at:

- 375px mobile
- 768px tablet
- 1024px desktop
- 1440px wide

## Interaction Checks

- Keyboard navigation and tab order
- Visible focus states
- Hover, focus, active, disabled, loading, empty, error, and success states
- Dialog, sheet, popover, dropdown, tooltip, command palette, and focus-trap behavior
- Chart drag, zoom, pan, resize, tooltip, and realtime update behavior when chart UI exists
- Overflow, clipping, layout shift, and broken z-index

## Console And Network

Check browser console errors and warnings relevant to changed flows. Check failed network requests, unauthorized responses, retries, stale states, and user-visible error handling.

## Screenshots

Capture before and after screenshots where possible for visual redesigns, layout fixes, chart changes, dialogs, and responsive behavior. Save under `output/playwright/<feature-or-task>/` or another repo-local output folder.

## Record Findings

Report:

- Routes tested
- Viewports tested
- Console and network status
- Screenshots captured
- Issues found and fixed
- Remaining risks
