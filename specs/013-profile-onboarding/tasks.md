# Tasks: Profile Onboarding Workflow

**Input**: Design documents from `specs/013-profile-onboarding/`

**Prerequisites**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md), [data-model.md](./data-model.md), [contracts/profile-onboarding-contract.md](./contracts/profile-onboarding-contract.md), [quickstart.md](./quickstart.md)

**Tests**: Required. The plan calls for route guard, API mapping, wizard validation, profile-page regression, and manual flow verification.

**Organization**: Tasks are grouped by the requested workstream. Story labels preserve traceability to the user stories in the spec.

## Story Mapping

- **[US1] Missing Profile Starts Onboarding**: Authenticated missing-profile users redirect to `/onboarding` without automatic creation or sign-out.
- **[US2] Complete Profile Wizard**: Users complete required wizard fields and create a profile only after review confirmation.
- **[US3] Existing Profile Skips Onboarding**: Authenticated users with profiles reach protected routes without onboarding.
- **[US4] Modern Responsive Onboarding Experience**: Wizard is polished, responsive, and supports avatar preview and visual risk selection.

## Format

Each task follows `- [ ] [TaskID] [P?] [Story?] Description with file path`.

## Phase 1: Remove Legacy Auto-Create Logic

**Purpose**: Remove behavior that treats a missing profile as something the frontend silently fixes.

- [X] T001 [P] [US1] Audit current profile creation and missing-profile call sites in `src/web/src/features/profile/profile-api.ts`, `src/web/src/features/profile/use-profile.ts`, `src/web/src/features/profile/profile-page.tsx`, `src/web/src/components/shared/protected-route.tsx`, and `src/web/src/features/settings/components/profile-settings-tab.tsx`
- [X] T002 [US1] Remove the `data === null` `EmptyState` branch and `EmptyState` import from `src/web/src/features/profile/profile-page.tsx`
- [X] T003 [US1] Replace any automatic `POST /profiles/me` or default-profile creation path found during T001 with explicit missing-profile handling in the same source file
- [X] T004 [US1] Ensure `getProfile()` no longer hides a profile 404 as normal empty data in `src/web/src/features/profile/profile-api.ts`
- [X] T005 [US1] Review profile-related settings fallback copy so missing current-user profile is not presented as the primary onboarding workflow in `src/web/src/features/settings/components/profile-settings-tab.tsx`

**Checkpoint**: Missing profile no longer renders the legacy profile-page empty state and no frontend path silently creates a profile.

## Phase 2: Create Onboarding Feature Module

**Purpose**: Add the dedicated wizard module and keep all new onboarding application code under `src/web/src/features/onboarding/`.

- [X] T006 [P] [US2] Create onboarding module exports in `src/web/src/features/onboarding/index.tsx`
- [X] T007 [P] [US2] Define `OnboardingDraft`, `RiskOption`, required field validation, avatar file limits, and submit payload helpers in `src/web/src/features/onboarding/onboarding-schema.ts`
- [X] T008 [US2] Implement wizard state, step navigation, validation state, avatar object URL cleanup, and duplicate-submit protection in `src/web/src/features/onboarding/use-onboarding.ts`
- [X] T009 [P] [US2] Implement the welcome and full-name step in `src/web/src/features/onboarding/components/welcome-step.tsx`
- [X] T010 [P] [US2] Implement the avatar drag/drop step with optional skip behavior in `src/web/src/features/onboarding/components/avatar-upload-step.tsx`
- [X] T011 [P] [US2] Implement Conservative, Balanced, and Aggressive risk cards in `src/web/src/features/onboarding/components/risk-level-step.tsx`
- [X] T012 [P] [US2] Implement typed and predefined investment goal input in `src/web/src/features/onboarding/components/investment-goal-step.tsx`
- [X] T013 [P] [US2] Implement the review and confirm summary in `src/web/src/features/onboarding/components/review-step.tsx`
- [X] T014 [P] [US4] Implement the progress indicator component in `src/web/src/features/onboarding/components/onboarding-stepper.tsx`
- [X] T015 [US2] Compose the five wizard steps, validation flow, create mutation, profile cache invalidation, retryable error state, and dashboard redirect in `src/web/src/features/onboarding/onboarding-page.tsx`
- [X] T016 [US2] Preserve entered wizard values across step navigation and failed submission in `src/web/src/features/onboarding/use-onboarding.ts`
- [X] T017 [US2] Add navigation-away protection or draft preservation for unsaved valid input in `src/web/src/features/onboarding/onboarding-page.tsx`

**Checkpoint**: `/onboarding` can render an independently testable wizard page once routed.

## Phase 3: ProtectedRoute Integration

**Purpose**: Add authenticated profile readiness checks, distinguish 404 from auth failure, and route missing-profile users to onboarding.

- [X] T018 [P] [US1] Add profile readiness loading, missing, existing, and error states to `src/web/src/components/shared/protected-route.tsx`
- [X] T019 [US1] Fetch `GET /api/v1/profiles/me` only after auth readiness is true and the user is authenticated in `src/web/src/components/shared/protected-route.tsx`
- [X] T020 [US1] Redirect authenticated users to `/onboarding` only when the profile request returns a confirmed 404 in `src/web/src/components/shared/protected-route.tsx`
- [X] T021 [US1] Bypass the profile-existence gate for the `/onboarding` route while keeping normal auth protection in `src/web/src/components/shared/protected-route.tsx`
- [X] T022 [US3] Render protected children without onboarding when `GET /api/v1/profiles/me` returns an existing profile in `src/web/src/components/shared/protected-route.tsx`
- [X] T023 [US1] Show a retryable protected-route error state for profile service errors that are not 404 or auth failures in `src/web/src/components/shared/protected-route.tsx`
- [X] T024 [US1] Ensure missing-profile 404 does not call `signOut()` or trigger unauthorized logout handling in `src/web/src/components/shared/protected-route.tsx`
- [X] T025 [US1] Add the protected `/onboarding` route and lazy import or direct import for `OnboardingPage` in `src/web/src/app-routes.tsx`
- [X] T026 [US3] Redirect users who already have a profile away from `/onboarding` to the dashboard or requested protected route in `src/web/src/app-routes.tsx` or `src/web/src/features/onboarding/onboarding-page.tsx`

**Checkpoint**: Route guard behavior works for missing profile, existing profile, profile errors, and the onboarding bypass.

## Phase 4: API Layer

**Purpose**: Add the profile creation contract and normalize the new profile fields.

- [X] T027 [P] [US2] Extend `ProfileDto` and profile endpoint contract types with `investment_goal`, `onboarding_completed`, and `user_state` in `src/web/src/lib/api-contracts.ts`
- [X] T028 [US2] Extend `Profile`, `profileFromDto()`, and `profileToDto` style helpers for `investmentGoal`, `onboardingCompleted`, and `userState` in `src/web/src/features/profile/profile-api.ts`
- [X] T029 [US2] Add `ProfileCreateInput` and `createProfile()` using `api.post(API_ENDPOINTS.profile, payload)` in `src/web/src/features/profile/profile-api.ts`
- [X] T030 [US2] Map `createProfile()` payload from camelCase wizard data to snake_case API fields including `onboarding_completed: true` in `src/web/src/features/profile/profile-api.ts`
- [X] T031 [US1] Add and export `isProfileMissingError()` or an equivalent 404 helper in `src/web/src/features/profile/profile-api.ts`
- [X] T032 [US2] Add `useCreateProfile()` or mutation wiring over `createProfile()` in `src/web/src/features/profile/use-profile.ts`
- [X] T033 [US1] Ensure profile read and create errors preserve enough status information for 404 routing and retryable UI in `src/web/src/features/profile/profile-api.ts`
- [X] T034 [US2] Ensure `avatar_url` is omitted when the avatar representation is not API-supported in `src/web/src/features/profile/profile-api.ts`

**Checkpoint**: The API layer exposes profile read, update, create, new fields, and missing-profile detection through shared API client calls only.

## Phase 5: UI Polish and Transitions

**Purpose**: Meet the visual and responsive onboarding requirements without introducing layout instability.

- [X] T035 [US4] Apply glass-style wizard surfaces, readable contrast, and restrained Tailwind styling in `src/web/src/features/onboarding/onboarding-page.tsx`
- [X] T036 [US4] Add smooth step enter and exit transitions with reduced-motion-safe behavior in `src/web/src/features/onboarding/onboarding-page.tsx`
- [X] T037 [US4] Add stable stepper dimensions, active/completed states, and accessible labels in `src/web/src/features/onboarding/components/onboarding-stepper.tsx`
- [X] T038 [US4] Add circular avatar preview, rejected-file feedback, and keyboard-accessible file selection in `src/web/src/features/onboarding/components/avatar-upload-step.tsx`
- [X] T039 [US4] Add icons, descriptions, selected state, and keyboard-accessible card selection in `src/web/src/features/onboarding/components/risk-level-step.tsx`
- [X] T040 [US4] Add mobile single-column stacking and no-horizontal-scroll responsive constraints in `src/web/src/features/onboarding/onboarding-page.tsx`
- [X] T041 [US4] Ensure button text, step labels, and review copy fit their containers at mobile and desktop widths in `src/web/src/features/onboarding/onboarding-page.tsx`
- [X] T042 [P] [US4] Update Profile and Onboarding design guidance in `docs/design/ui-layout.md`

**Checkpoint**: The onboarding page is usable on mobile and desktop, with visible progress, smooth transitions, avatar preview, and risk cards.

## Phase 6: Tests and Verification

**Purpose**: Prove the new flow works, the legacy behavior is gone, and the existing test suite remains healthy.

- [X] T043 [P] [US1] Add profile 404 missing-state and non-404 error tests in `src/web/src/features/profile/profile-api.test.ts`
- [X] T044 [P] [US2] Add `createProfile()` payload mapping and response normalization tests in `src/web/src/features/profile/profile-api.test.ts`
- [X] T045 [P] [US2] Add `useCreateProfile()` success and failure mutation tests in `src/web/src/features/profile/use-profile.test.tsx`
- [X] T046 [P] [US1] Add missing-profile redirect and no-auto-create assertions in `src/web/src/components/shared/protected-route.test.tsx`
- [X] T047 [P] [US1] Add onboarding route bypass and no-redirect-loop assertions in `src/web/src/components/shared/protected-route.test.tsx`
- [X] T048 [P] [US3] Add existing-profile protected-content render assertions in `src/web/src/components/shared/protected-route.test.tsx`
- [X] T049 [P] [US2] Add wizard navigation, required-field validation, avatar skip, and submit-on-review tests in `src/web/src/features/onboarding/onboarding-page.test.tsx`
- [X] T050 [P] [US2] Add failed profile creation preservation and retry tests in `src/web/src/features/onboarding/onboarding-page.test.tsx`
- [X] T051 [P] [US4] Add avatar preview, risk-card selection, stepper progress, and mobile layout assertions in `src/web/src/features/onboarding/onboarding-page.test.tsx`
- [X] T052 [US1] Update the legacy null-profile assertion in `src/web/src/features/profile/profile-page.test.tsx`
- [X] T053 [US1] Update or remove the obsolete `"No profile found"` profile workflow expectation in `src/web/src/components/shared/protected-workflow-state.integration.test.tsx`
- [X] T054 [US1] Run the legacy auto-create regression scan from `specs/013-profile-onboarding/quickstart.md` against `src/web/src`
- [X] T055 Run focused frontend tests from `src/web/package.json` for `src/web/src/features/profile`, `src/web/src/components/shared`, `src/web/src/features/onboarding`, and `src/web/src/app-routes.tsx`
- [X] T056 Run the existing frontend test suite from `src/web/package.json` with `npm test`
- [X] T057 Run lint validation from `src/web/package.json` with `npm run lint`
- [X] T058 Run production build validation from `src/web/package.json` with `npm run build`
- [X] T059 Execute the manual Login -> Dashboard -> `/onboarding` -> create profile -> Dashboard -> refresh checklist in `specs/013-profile-onboarding/quickstart.md`
- [X] T060 Summarize files changed, docs updated, tests added, demo or manual verification performed, and validation commands in `specs/013-profile-onboarding/quickstart.md`

**Checkpoint**: Tests, build, lint, regression scan, and manual flow verification are complete.

## Dependencies and Execution Order

### Workstream Dependencies

- Phase 1 must happen before profile redirect behavior is considered complete.
- Phase 4 should start before Phase 2 submission wiring and Phase 3 404 routing, because both need normalized profile errors and `createProfile()`.
- Phase 3 can start after T031 and T033 provide reliable 404 status detection.
- Phase 2 can start in parallel with Phase 4 until final submit wiring depends on T029 through T032.
- Phase 5 depends on the main onboarding components from Phase 2.
- Phase 6 depends on the corresponding implementation tasks, with individual tests runnable as each slice lands.

### Story Dependencies

- **US1** is the MVP safety path: remove legacy creation, detect 404, redirect to onboarding, prevent sign-out.
- **US2** depends on API create support and delivers profile creation after final confirmation.
- **US3** depends on the same profile readiness gate as US1 and proves existing users skip onboarding.
- **US4** depends on the onboarding page and components from US2.

## Parallel Opportunities

- T006, T007, T009, T010, T011, T012, T013, and T014 can run in parallel after the onboarding directory exists.
- T027 can run in parallel with component construction because it edits shared contract types.
- T043 through T051 can be drafted in parallel once expected interfaces are defined.
- T042 can run in parallel with frontend code once UI decisions are stable.

## Independent Test Criteria

- **US1**: Authenticated profile 404 redirects to `/onboarding`, does not call profile create, does not sign out, and does not show the legacy profile page empty state.
- **US2**: Valid wizard input creates one profile on the review step with `onboarding_completed: true`, redirects to dashboard, and preserves data on creation failure.
- **US3**: Existing profile returns `200` and protected content renders without visiting `/onboarding`.
- **US4**: Wizard displays progress, avatar preview, risk selection, transitions, and mobile single-column layout without horizontal overflow.

## MVP Scope

Complete Phase 1, Phase 4 tasks T027 through T033, Phase 3 tasks T018 through T025, and the minimum Phase 2 route target T006 through T015. Then verify US1 with T043, T046, T047, T052, T054, and T055.

## Format Validation

All implementation tasks use markdown checkboxes, sequential `T###` IDs, story labels where the task maps to a user story, `[P]` only for parallelizable work, and concrete file paths.
