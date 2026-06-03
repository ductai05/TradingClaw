# Feature Specification: Profile Onboarding Workflow

**Feature Branch**: `013-profile-onboarding`

**Created**: 2026-06-03

**Status**: Draft

**Input**: User description: "Profile Onboarding Workflow, redirect users with missing profiles to a dedicated profile creation wizard, remove legacy automatic default profile creation, and create the profile only after explicit user confirmation."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Missing Profile Starts Onboarding (Priority: P1)

A newly authenticated user, or a user whose profile was deleted, is directed to profile onboarding when the system determines that no current-user profile exists.

**Why this priority**: Users without profiles cannot safely use profile-dependent workspace features. The current silent default creation path hides missing user input and produces incomplete profile data.

**Independent Test**: Simulate an authenticated user whose current-user profile lookup reports no profile. Verify that the user is sent to onboarding, no default profile is created automatically, and the user sees the first onboarding step.

**Acceptance Scenarios**:

1. **Given** an authenticated user has no profile, **When** the protected workspace checks profile readiness, **Then** the user is redirected to `/onboarding`.
2. **Given** an authenticated user has no profile, **When** profile readiness is checked, **Then** the system does not create a default profile without user confirmation.
3. **Given** a missing profile is detected after a page refresh, **When** the protected workspace restores auth state, **Then** the user remains signed in and is directed to onboarding rather than logged out.

---

### User Story 2 - Complete Profile Wizard (Priority: P1)

A user can complete a guided onboarding wizard, review their choices, and create their profile only after confirming the collected information.

**Why this priority**: This is the core replacement for the legacy automatic profile creation workflow.

**Independent Test**: Complete all required wizard steps with valid input, submit the review step, verify that a profile is created with onboarding marked complete, and verify that the user is redirected to the Dashboard.

**Acceptance Scenarios**:

1. **Given** a user is on `/onboarding`, **When** they enter a valid full name, optionally add an avatar, select a risk level, provide an investment goal, and confirm the review step, **Then** a profile is created and the user is redirected to the Dashboard.
2. **Given** required fields are missing, **When** the user tries to continue or submit, **Then** the wizard blocks progress with clear field-level feedback.
3. **Given** profile creation fails, **When** the user submits the review step, **Then** the wizard preserves entered data and shows a retryable error state.

---

### User Story 3 - Existing Profile Skips Onboarding (Priority: P1)

An authenticated user who already has a profile enters the Dashboard or originally requested protected route without seeing onboarding.

**Why this priority**: Existing users must not be forced through profile creation again.

**Independent Test**: Simulate an authenticated user with an existing current-user profile and verify that the user reaches the Dashboard or requested protected route without visiting `/onboarding`.

**Acceptance Scenarios**:

1. **Given** an authenticated user has an existing profile, **When** profile readiness is checked after login, **Then** the user reaches the Dashboard without onboarding.
2. **Given** an authenticated user has an existing completed profile, **When** they refresh a protected route, **Then** the protected content remains accessible after loading completes.

---

### User Story 4 - Modern Responsive Onboarding Experience (Priority: P2)

A user can complete onboarding on desktop or mobile through a polished multi-step wizard with progress feedback, visual risk selection, and optional avatar preview.

**Why this priority**: The onboarding workflow is the first product experience for new users and must be understandable, reassuring, and efficient.

**Independent Test**: Render the onboarding wizard at mobile and desktop viewport sizes. Verify progress indication, one active step at a time, avatar preview behavior, risk option selection, review content, and navigation between steps.

**Acceptance Scenarios**:

1. **Given** a user opens onboarding on a narrow screen, **When** the wizard renders, **Then** each step is readable in a single-column layout without horizontal scrolling.
2. **Given** a user uploads or drags in a supported avatar image, **When** the file is accepted, **Then** a circular preview is shown before submission.
3. **Given** a user selects a risk level card, **When** they continue, **Then** the review step shows the chosen risk profile and description.

---

### Edge Cases

- Existing authenticated users with completed profiles must not be redirected to onboarding.
- Missing-profile detection must not trigger sign-out.
- A temporary profile service outage must show an error or retry state, not onboarding, unless the response specifically indicates a missing profile.
- Profile creation must not run automatically during profile lookup, Dashboard render, route guard evaluation, or profile page render.
- The profile page must not show an empty-state fallback for missing current-user profile data when onboarding is the required next step.
- If a profile is created in another tab while onboarding is open, submitting should either succeed idempotently or explain that the profile already exists and route the user to the Dashboard.
- If an authenticated session expires during onboarding, the user should be sent through the normal sign-in recovery path without losing already entered draft data when practical.
- Avatar upload must reject unsupported file types and oversized files with clear feedback.
- Avatar upload must be optional, and skipping it must not block profile creation.
- Navigation away from onboarding with unsaved valid input should avoid accidental data loss through confirmation or state preservation.
- Raw auth tokens, refresh tokens, and profile service credentials must never be logged or displayed.
- This feature must not add backend runtime code, database migrations, live trading behavior, or real trading enablement.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The system MUST detect when an authenticated user's current profile is missing before allowing normal protected workspace usage.
- **FR-002**: When a missing profile is detected, the system MUST redirect the authenticated user to `/onboarding`.
- **FR-003**: The system MUST NOT automatically create a default profile when the current profile is missing.
- **FR-004**: The system MUST remove the missing-profile empty-state fallback from the profile page and treat missing profile data as an onboarding requirement.
- **FR-005**: Users with an existing profile MUST skip onboarding and proceed to the Dashboard or originally requested protected route.
- **FR-006**: The onboarding page MUST present a multi-step wizard with a visible progress indicator.
- **FR-007**: The wizard MUST include a welcome and full-name step with full name required.
- **FR-008**: The wizard MUST include an optional avatar step with drag-and-drop selection and circular preview.
- **FR-009**: The wizard MUST include three visual risk-level choices: Conservative, Balanced, and Aggressive, mapped to low, medium, and high risk levels.
- **FR-010**: The wizard MUST include an investment goal step that accepts typed input and may offer predefined choices.
- **FR-011**: The wizard MUST include a review and confirm step that summarizes all entered profile information before creation.
- **FR-012**: Profile creation MUST occur only after the user confirms the review step.
- **FR-013**: The created profile MUST include the user's full name, email, selected risk level, investment goal, onboarding completion status, and user state.
- **FR-014**: Successful profile creation MUST mark onboarding as completed.
- **FR-015**: Successful profile creation MUST redirect the user to the Dashboard.
- **FR-016**: The wizard MUST preserve entered data when navigating between steps.
- **FR-017**: Validation errors, missing-profile detection, profile creation failures, and loading states MUST be visible and understandable to users.
- **FR-018**: Avatar upload MUST be optional and MUST support a temporary display-safe representation if permanent asset storage is not yet available.
- **FR-019**: The onboarding UI MUST use modern glass-style cards, smooth step transitions, and a mobile-responsive single-column layout.
- **FR-020**: All profile reads and writes touched by this feature MUST use the existing shared protected request path for frontend API calls.
- **FR-021**: This feature MUST NOT log raw auth tokens, refresh tokens, profile credentials, or browser-exposed secrets.
- **FR-022**: This feature MUST NOT change backend authentication verification, add database scripts, add legacy backend paths, or enable live trading.

### Key Entities

- **User Profile**: The persistent current-user profile required before normal workspace usage. Key attributes include full name, email, risk level, investment goal, onboarding completion status, user state, and optional avatar representation.
- **Onboarding Draft**: The temporary in-progress values collected by the wizard before profile creation. Key attributes include full name, optional avatar preview, selected risk level, investment goal, and current step.
- **Risk Level Option**: A selectable profile preference presented as Conservative, Balanced, or Aggressive. Each option has a label, risk value, icon or visual marker, and user-facing description.
- **Avatar Preview**: Optional display-only image preview selected during onboarding before profile creation is confirmed.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100% of authenticated missing-profile cases route to `/onboarding` without automatic profile creation.
- **SC-002**: 100% of authenticated users with existing profiles reach the Dashboard or requested protected route without seeing onboarding.
- **SC-003**: Users can complete the required onboarding fields and submit profile creation in under 3 minutes during usability testing.
- **SC-004**: At least 95% of onboarding attempts with valid required input complete without user-visible validation or navigation errors.
- **SC-005**: The onboarding wizard remains usable without horizontal scrolling at common mobile, tablet, and desktop viewport widths.
- **SC-006**: Regression checks show zero automatic profile creation calls triggered by profile lookup, Dashboard render, route guard evaluation, or profile page render.
- **SC-007**: Profile creation failure and missing-profile detection paths both show user-visible loading, error, and retry or recovery states.

## Assumptions

- The authenticated user's email is available from the existing session or profile identity context and does not need to be edited in the wizard.
- Avatar upload is optional. A display-safe temporary representation is acceptable for the first version if permanent file storage is deferred.
- Onboarding completion is represented by a completed flag in the created profile.
- Missing profile is distinct from service outage, unauthorized access, and validation failure.
- Existing profile reads and writes remain part of the authenticated frontend experience.
- This is a frontend workflow feature. Backend auth verification, database schema, and live trading behavior remain unchanged.
