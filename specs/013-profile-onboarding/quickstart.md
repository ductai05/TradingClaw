# Quickstart: Profile Onboarding Workflow

## Implementation Checklist

1. Add `createProfile()` and extend profile DTO mappings for `investment_goal`, `onboarding_completed`, and `user_state`.
2. Add a profile missing error helper that treats `404` as onboarding state.
3. Update `ProtectedRoute` to check profile readiness after auth readiness, with `/onboarding` bypass.
4. Add `/onboarding` route in `app-routes.tsx`.
5. Build `src/web/src/features/onboarding/` wizard with five steps.
6. Remove profile auto-create behavior if found.
7. Remove `ProfilePage` null `EmptyState` fallback and update tests.
8. Update `docs/design/ui-layout.md`.

## Recommended Test Commands

Run from the repository root unless noted.

```powershell
Set-Location -LiteralPath 'D:\Y3S2\[SE4AI]_TradingClaw\src\web'
npm test
npm run lint
npm run build
```

Focused tests during implementation:

```powershell
Set-Location -LiteralPath 'D:\Y3S2\[SE4AI]_TradingClaw\src\web'
npm test -- --run src/features/profile src/components/shared src/features/onboarding src/app-routes.test.tsx
```

## Manual Verification

1. Sign in as a user whose `GET /api/v1/profiles/me` returns 404.
2. Confirm the app redirects to `/onboarding`.
3. Confirm no `POST /api/v1/profiles/me` occurs before the Review & Confirm submit.
4. Enter full name, optionally upload an avatar and verify circular preview.
5. Select risk level, enter investment goal, review, and submit.
6. Confirm `POST /api/v1/profiles/me` sends `onboarding_completed: true`.
7. Confirm successful create redirects to dashboard and dashboard API calls continue.
8. Refresh the page and confirm the existing profile skips onboarding.
9. Sign in as a user with an existing profile and confirm dashboard loads directly.

## Regression Scans

```powershell
Set-Location -LiteralPath 'D:\Y3S2\[SE4AI]_TradingClaw'
rg -n "No profile found|create default|default profile|POST /api/v1/profiles/me|post<.*profiles|api\\.post\\(API_ENDPOINTS\\.profile" src/web/src
```

Expected result after implementation:

- No legacy default-profile creation remains.
- `createProfile()` is the only profile create helper.
- Any profile null UI is no longer the primary missing-profile workflow.

## Documentation Verification

Confirm `docs/design/ui-layout.md` includes:

- `/onboarding` route.
- Missing-profile redirect behavior.
- Required and optional onboarding fields.
- Five-step wizard.
- Avatar preview behavior.
- Mobile stacked layout guidance.
