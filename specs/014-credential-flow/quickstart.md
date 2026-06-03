# Quickstart: Credential Flow

## Prerequisites

- Worktree branch: `tier2/credential-flow`
- Frontend dependencies installed in `src/web`
- No real exchange credentials used during local verification

## Baseline Gates

```bash
cd src/web
npm run build
npm test -- --passWithNoTests
```

## Focused Test Loop

```bash
cd src/web
npm test -- components/add-credential-dialog.test.tsx components/credentials-settings-tab.test.tsx --passWithNoTests
```

## Browser Verification

```bash
cd src/web
npm run dev -- --port 5173
```

Open `http://localhost:5173/settings`, then navigate to Settings > Credentials.

Verify:

- Empty credentials state is visible.
- Add Credential dialog opens.
- Binance and Binance Testnet selector options are available.
- API key field accepts typed non-real input.
- Secret key field accepts typed non-real input and is a password field.
- Optional label field accepts typed input.
- Submit calls the credential API path through the frontend client.
- Success and error toasts appear in the relevant mocked or local API states.
- Credential card appears after success.
- Edit or rotate flow submits replacement values without showing stored secrets.
- Delete confirmation dialog opens, can cancel, and can confirm deletion.
- Browser console does not show raw API key, secret key, auth token, or credential secret values.

Capture screenshots for:

- Empty credentials state
- Add Credential dialog
- Credential card list
- Delete confirmation dialog

## Final Gates

```bash
cd src/web
npm run build
npm test -- --passWithNoTests
```
