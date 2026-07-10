# Research: Profile Onboarding Workflow

## Decision 1: Where to detect a missing profile

**Decision**: Detect missing profile in `ProtectedRoute` for authenticated protected routes, with an explicit bypass for `/onboarding`.

**Rationale**: The missing-profile condition is part of protected workflow readiness, not a profile page concern. Centralizing it prevents every protected page from duplicating the same `GET /profiles/me` check. The bypass prevents an infinite redirect loop when the onboarding page itself is rendered for a user with no profile.

**Alternatives considered**:

- Dashboard-only check: rejected because users could enter other protected routes directly and skip onboarding.
- Profile page empty state: rejected because the new workflow requires redirect and profile creation, not passive null rendering.

## Decision 2: How to represent profile 404

**Decision**: Treat `GET /profiles/me` 404 as a domain-specific missing-profile state, not an auth failure and not a generic empty profile.

**Rationale**: A missing profile means the authenticated user needs onboarding. It should not trigger sign-out and should not call `POST /profiles/me` automatically.

**Alternatives considered**:

- Return `null` from `getProfile()`: rejected because it hides the difference between an absent profile and other data issues.
- Auto-create default profile on 404: rejected by the feature spec.

## Decision 3: Avatar storage

**Decision**: Implement drag/drop and circular preview locally. Keep avatar optional. Submit `avatar_url` only when the existing API accepts the chosen representation; otherwise omit it on create.

**Rationale**: Supabase Storage is a valid long-term avatar storage option, but this feature does not define a bucket, access policy, URL mode, or upload convention. Adding those would require storage provisioning and policy decisions outside the current frontend scope.

**Evidence**: Supabase Storage documentation supports uploading files and serving assets by public or signed URLs. That confirms feasibility, but it does not remove the need for project-specific bucket and policy decisions.

**Alternatives considered**:

- Create a new Supabase Storage bucket now: rejected due undefined bucket and policy requirements.
- Store base64 permanently in profile: rejected as a default because it can increase payload size and may not match backend profile validation.

## Decision 4: Onboarding persistence

**Decision**: Save to the backend only on final review submit. Keep intermediate step data in local wizard state.

**Rationale**: This avoids partial profiles and directly satisfies the removal of auto-created default profiles. It also keeps error handling simple: no profile exists until the user confirms.

**Alternatives considered**:

- Save each step: rejected because it creates partial profile states and complicates validation.
- Persist draft in backend: rejected because no draft endpoint exists in the spec.

## Decision 5: Step skipping

**Decision**: Avatar is optional and skippable. Full name, risk level, and investment goal are required.

**Rationale**: The spec marks avatar optional and lists profile schema fields needed for a completed profile. The submit payload must set `onboarding_completed: true`, so required fields should be complete before the profile is created.

## Decision 6: Onboarding UI module shape

**Decision**: Build onboarding as a dedicated feature module with a page component, small step components, a reducer or hook for wizard state, and tests colocated with the feature.

**Rationale**: The wizard has multi-step interaction, validation, upload preview, and submission. A feature module keeps this behavior isolated from profile display and settings.

## Decision 7: Test focus

**Decision**: Prioritize route guards, 404 handling, create payload mapping, wizard validation, and regression coverage for removed auto-create behavior.

**Rationale**: The highest-risk failures are redirect loops, accidental profile creation, and authenticated users being logged out or blocked incorrectly.
