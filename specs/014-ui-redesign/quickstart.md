# Quickstart: TradingClaw Tier 2 UI Redesign

## Baseline Gates

From `src/web`:

```bash
npm run build
npm test -- --passWithNoTests
```

Baseline result recorded before implementation:

- Build: passed.
- Tests: passed with 72 test files and 209 tests.

## Local Development

From `src/web`:

```bash
npm run dev -- --port 5174
```

Open:

```text
http://localhost:5174
```

## Manual Verification Paths

- `/bots`
- `/alerts`
- `/journal`
- `/settings`

## Required Browser Checks

- Bots grid view renders and filters work.
- Bots list view renders and filters are preserved.
- Alerts stats, filters, bulk actions, and pagination work.
- Journal calendar, entry form, entry list, local persistence, and AI Tutor panels work.
- Settings Profile tab renders polished form sections.
- Settings Notifications tab renders grouped toggles.
- Settings Appearance tab renders live theme preview.
- Responsive layout works at mobile, tablet, and desktop widths.
- Hover, dropdown, dialog, toggle, filter, and pagination interactions have no rendering errors.

## Required Screenshots

- Bots grid view.
- Bots list view.
- Alerts page.
- Journal page.
- Settings Profile tab.
- Settings Notifications tab.
- Settings Appearance tab.

## Final Gates

From `src/web`:

```bash
npm run build
npm test -- --passWithNoTests
```
