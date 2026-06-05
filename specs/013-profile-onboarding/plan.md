# Implementation Plan: Profile Onboarding Workflow

**Branch**: `013-profile-onboarding` | **Date**: 2026-06-03 | **Spec**: [spec.md](./spec.md)

## Summary

Replace the legacy missing-profile behavior with an explicit onboarding flow. A protected user whose `GET /api/v1/profiles/me` returns `404 Not Found` is redirected to `/onboarding`; the onboarding wizard collects the required profile fields and creates the profile with `POST /api/v1/profiles/me` only after final confirmation. Existing users with a profile continue directly to the dashboard.

## Technical Context

**Language/Version**: TypeScript, React 19, Vite, Node/npm workspace under `src/web`  
**Primary Dependencies**: React Router, TanStack Query, Zustand auth store, shadcn/ui, Radix UI, TailwindCSS, Supabase JS client, shared API client  
**Storage**: Existing Supabase Auth session storage remains unchanged. Onboarding form state stays client-side until final submit. Avatar upload uses local drag/drop preview and temporary data URL or omitted `avatar_url` payload unless an approved Supabase Storage bucket and policies already exist.  
**Testing**: Vitest with jsdom, React Testing Library, route/component tests, API client or MSW-style request mocks already present in frontend tests  
**Target Platform**: Browser SPA  
**Project Type**: Frontend feature module with no backend auth verification changes  
**Performance Goals**: Protected route profile check should add one profile request per authenticated route restoration, avoid duplicate POSTs, and keep mobile wizard layout stable without horizontal overflow  
**Constraints**: Do not change backend auth verification logic. Keep the existing Supabase storage adapter intact. Do not hardcode tokens, API URLs, Supabase keys, or browser-exposed secrets. All API calls must use the shared API client. No production token logging.  
**Scale/Scope**: One onboarding module, one new route, profile API expansion, protected-route profile gate, profile page fallback removal, UI design documentation update

## Constitution Check

| Gate | Status | Notes |
| --- | --- | --- |
| Frontend code under `src/web/src` | PASS | All application changes are scoped to frontend source. |
| Shared API client for API calls | PASS | `createProfile()` and readiness checks use existing profile API helpers over the shared client. |
| Runtime config via `VITE_*` | PASS | No new runtime secrets or hardcoded endpoints. |
| Supabase auth storage unchanged | PASS | Auth adapter remains as implemented in `src/web/src/lib/supabase.ts`. |
| Backend verification unchanged | PASS | No JWT, JWKS, or backend auth verifier changes. |
| Tests included | PASS | Plan requires route, hook, API, and wizard regression tests. |
| Docs updated | PASS | `docs/design/ui-layout.md` update is part of implementation scope. |

## Design Decisions

### Avatar Storage

Use a local drag/drop preview and keep the avatar optional. Submit `avatar_url` only when the chosen representation is supported by the existing API contract. For this implementation, prefer a temporary data URL only if the existing profile API accepts it; otherwise omit `avatar_url` on create and keep the preview client-side.

Supabase Storage is not selected for the first implementation because no bucket name, RLS policy, upload endpoint, or public/signed URL convention is defined in the spec. Adding it would expand the feature into storage provisioning and security policy work. A future storage-backed version should use a dedicated avatar bucket and documented access policy.

### Onboarding Persistence

Persist onboarding data only on final submit. Step navigation stores draft data in local component state or a reducer. No `POST /profiles/me` is sent until the Review & Confirm step.

This prevents partial profiles, avoids server cleanup logic, and directly removes the legacy auto-create behavior.

### Step Skipping

Allow skipping only the avatar step. Require full name, risk level, and investment goal before final submission. The review step shows validation errors and disables submit until required fields are complete.

## Implementation Scope

### New Files

```text
src/web/src/features/onboarding/
  onboarding-page.tsx
  onboarding-schema.ts
  use-onboarding.ts
  components/onboarding-stepper.tsx
  components/avatar-upload-step.tsx
  components/risk-level-step.tsx
  components/review-step.tsx
  onboarding-page.test.tsx
```

### Modified Files

```text
src/web/src/app-routes.tsx
src/web/src/components/shared/protected-route.tsx
src/web/src/features/profile/profile-api.ts
src/web/src/features/profile/use-profile.ts
src/web/src/features/profile/profile-page.tsx
src/web/src/lib/api-contracts.ts
docs/design/ui-layout.md
```

### Legacy Removal Targets

Search and remove any code that automatically creates a profile after `GET /profiles/me` returns 404. Also remove the `ProfilePage` null `EmptyState` fallback, since missing profiles should reach `/onboarding` instead of a profile-page empty state.

## Route and Data Flow

1. User signs in through Supabase Auth.
2. Auth provider finishes restoration and `ProtectedRoute` sees the user as authenticated.
3. `ProtectedRoute` requests `GET /api/v1/profiles/me` through profile API helpers.
4. If the response is `200`, protected children render normally.
5. If the response is `404`, redirect to `/onboarding` and preserve no automatic profile creation.
6. `/onboarding` remains auth-protected but bypasses the profile-existence gate.
7. User completes required wizard fields and submits final review.
8. `createProfile()` sends `POST /api/v1/profiles/me` with snake_case payload and `onboarding_completed: true`.
9. On success, invalidate profile query cache and redirect to dashboard.

## Testing Strategy

1. Unit test `profile-api.createProfile()` maps camelCase form data to the expected snake_case payload and returns normalized profile data.
2. Unit test profile missing error detection distinguishes 404 from auth 401 and generic server errors.
3. Route test `ProtectedRoute` redirects authenticated users to `/onboarding` on profile 404.
4. Route test `ProtectedRoute` renders protected routes when profile exists.
5. Route test `/onboarding` does not redirect to itself when profile is missing.
6. Component test onboarding wizard validates required fields, allows avatar skip, previews selected avatar, advances steps, submits once, and redirects on success.
7. Regression test that no default profile creation occurs on 404 before final onboarding submit.
8. Update or remove profile page empty-state tests to match the new route-level behavior.

## Documentation Plan

Update `docs/design/ui-layout.md` Profile / Onboarding section with:

- Missing-profile redirect behavior.
- `/onboarding` wizard route.
- Five-step wizard structure.
- Required versus optional fields.
- Avatar preview storage decision.
- Glassmorphism, stepper, mobile single-column layout requirements.

## Phase Outputs

- [research.md](./research.md)
- [data-model.md](./data-model.md)
- [contracts/profile-onboarding-contract.md](./contracts/profile-onboarding-contract.md)
- [quickstart.md](./quickstart.md)
