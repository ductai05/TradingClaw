# Feature Specification: Authentication Flow and UI Enhancements

**Feature Branch**: `010-auth-ui-enhancements`

**Created**: 2026-06-01

**Status**: Draft

**Input**: User description: "Add complete authentication flow and comprehensive UI enhancements to the TradingClaw frontend, including login, registration, password reset, protected routes, dashboard, market, bot management, global UI, settings, and profile improvements."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Visitor signs in and reaches the protected app (Priority: P1)

An anonymous visitor can open the application, sign in with email and password, optionally choose a remembered session, and land in the authenticated TradingClaw workspace without seeing protected content before authentication succeeds.

**Why this priority**: Without a complete sign-in flow, protected dashboard, market, bot, alerts, journal, and reports workflows cannot be safely exposed to real users.

**Independent Test**: Start as an anonymous visitor, open a protected route, verify redirection to sign-in, submit valid credentials, verify arrival at the requested protected area, refresh the page, and verify the session behavior matches the remembered-session choice.

**Acceptance Scenarios**:

1. **Given** an anonymous visitor opens `/market`, **When** no valid session exists, **Then** the visitor is redirected to `/login` and protected market content is not rendered.
2. **Given** a visitor enters valid credentials on `/login`, **When** authentication succeeds, **Then** the visitor becomes an authenticated user and can access dashboard, market, bots, alerts, journal, and reports pages.
3. **Given** a visitor enters invalid credentials, **When** sign-in fails, **Then** the form displays a field or form-level error and keeps the visitor on the sign-in page without exposing protected content.

---

### User Story 2 - Visitor creates or recovers an account (Priority: P1)

An anonymous visitor can create an account with email, password, full name, confirmed password, and accepted terms, then recover access through forgot-password and reset-password flows when needed.

**Why this priority**: Registration and recovery are required for self-service onboarding and account continuity.

**Independent Test**: Register with valid data, reject invalid or mismatched form values, request a password reset link, open the reset route, set a new password, and verify the user can sign in with the new password.

**Acceptance Scenarios**:

1. **Given** a visitor completes the registration form with matching valid passwords and accepted terms, **When** registration succeeds, **Then** the account is created and the visitor receives a clear next step.
2. **Given** a visitor enters mismatched passwords or leaves terms unchecked, **When** the form is submitted, **Then** the form prevents submission and displays specific validation messages.
3. **Given** a visitor requests a password reset for an account email, **When** the request is accepted, **Then** the visitor sees confirmation that reset instructions were sent.
4. **Given** a visitor opens a valid reset-password link, **When** the new passwords match policy and confirmation, **Then** the password is updated and the visitor can return to sign-in.

---

### User Story 3 - Authenticated user works from an enhanced dashboard (Priority: P2)

An authenticated user sees a richer dashboard with portfolio value, active bot status, recent alerts, market overview, and quick actions that help them move into common trading workflows.

**Why this priority**: The dashboard should become the operational starting point for repeated use, not just a collection of static panels.

**Independent Test**: Sign in, open the dashboard, verify portfolio, bot, alert, market, and quick-action sections render meaningful loading, error, empty, and populated states without layout breakage on desktop and mobile.

**Acceptance Scenarios**:

1. **Given** an authenticated user has dashboard data available, **When** the dashboard loads, **Then** portfolio value, active bots, recent alerts, market overview, and quick actions are visible and scannable.
2. **Given** dashboard data is unavailable, **When** the page loads, **Then** each affected section shows a clear loading, empty, or error state rather than blank content or an endless spinner.

---

### User Story 4 - Authenticated user analyzes markets and manages bots (Priority: P2)

An authenticated user can analyze markets with a full chart workspace, symbol search, watchlist, and ticker information, then create and inspect bots through a guided flow with review and performance context.

**Why this priority**: Market analysis and bot management are core authenticated workflows and need enough structure for users to make decisions without navigating fragmented screens.

**Independent Test**: Search for a supported symbol, change timeframes, reorder the watchlist, run through the bot creation wizard, review the summary, create the bot, and inspect performance and simulation history states.

**Acceptance Scenarios**:

1. **Given** an authenticated user opens the market page, **When** market data is available, **Then** the user can inspect a large chart, switch timeframes, see current prices, search symbols, and manage a watchlist.
2. **Given** an authenticated user starts bot creation, **When** the user completes strategy, parameter, review, and create steps, **Then** the bot is created or a recoverable validation error is shown.
3. **Given** a bot has configured price levels, **When** the user reviews it, **Then** trailing stop and OCO levels are visible in context with the chart or a clear unavailable state is shown.

---

### User Story 5 - Authenticated user personalizes settings and global UI (Priority: P2)

An authenticated user can personalize the app through theme selection, notification preferences, profile details, credential management, connected exchange status, keyboard shortcuts, breadcrumbs, mobile navigation, and recoverable error pages.

**Why this priority**: Personalization, navigation, and recoverability reduce friction after the core authentication and workflow improvements are in place.

**Independent Test**: Sign in, switch theme, refresh the app, edit profile settings, inspect masked credentials, update notification preferences, trigger the command palette, navigate on mobile, and verify error boundary retry behavior.

**Acceptance Scenarios**:

1. **Given** an authenticated user changes theme preference, **When** the app is refreshed, **Then** the chosen theme remains active.
2. **Given** an authenticated user opens settings, **When** profile, credential, notification, and exchange status sections are available, **Then** the user can review or update each supported section and receives confirmation or clear errors.
3. **Given** an authenticated user encounters a recoverable application error, **When** the error page is shown, **Then** the user can retry or navigate away without losing the entire session.

---

### Edge Cases

- Expired, revoked, malformed, or missing sessions redirect protected routes to `/login` without rendering protected content first.
- Authentication provider outage shows a recoverable error and does not switch to mocked authentication.
- Network timeout during login, registration, reset request, or password update leaves form input intact and provides retry guidance.
- Password reset links that are expired, already used, or malformed show a safe error and a path back to request a new reset link.
- Registration fails for existing email addresses without revealing unnecessary account details.
- Password strength feedback updates while typing and rejects passwords below the project password policy.
- Remembered sessions survive refresh; non-remembered sessions end when the browser session ends.
- Changing the remember-me selection for an active session migrates that session between localStorage and sessionStorage without duplicating stale auth records.
- Social login placeholders are visibly disabled or marked as future options and cannot start a broken auth flow.
- Auth tokens are never displayed in UI, console output, error messages, or production logs.
- Mobile layouts at narrow widths avoid horizontal scrolling and keep primary navigation reachable.
- Dashboard, market, bot, alerts, settings, and profile sections handle empty datasets, partial data, backend errors, and unauthorized responses independently.
- Watchlist reorder handles drag cancellation, duplicate symbols, unavailable symbols, and persistence failure without corrupting the visible list.
- Bot creation prevents submission until required strategy, parameter, and review fields are complete.
- Credential-management controls show masked values only and require confirmation before rotate or delete actions.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The system MUST provide public authentication routes for sign-in, registration, forgot password, and reset password.
- **FR-002**: The system MUST protect dashboard, market, bots, alerts, journal, and reports routes from anonymous visitors.
- **FR-003**: The system MUST redirect anonymous or expired-session users to `/login` when they attempt to access protected pages.
- **FR-004**: The login flow MUST support email, password, remember-me selection, links to registration and password recovery, visible validation errors, and a recoverable failed-login state.
- **FR-005**: The registration flow MUST support email, password, confirm password, full name, terms acceptance, validation errors, and a clear post-registration next step.
- **FR-006**: The forgot-password flow MUST accept an email address and show confirmation or recoverable error feedback after the reset request.
- **FR-007**: The reset-password flow MUST accept a reset callback, validate new password and confirmation, update the password when valid, and show clear recovery guidance when invalid.
- **FR-008**: The authentication state MUST expose current user, loading state, error state, authenticated status, login, logout, registration, password reset request, password update, and current-user retrieval behavior to the application.
- **FR-009**: The system MUST preserve or discard authenticated sessions according to the user's remember-me selection; when the selection changes for an active session, the session MUST migrate between localStorage for remembered sessions and sessionStorage for non-remembered sessions, and full logout MUST prune both storage locations.
- **FR-010**: Protected API requests MUST include the authenticated user's valid session when available and MUST handle unauthorized or expired sessions by clearing stale auth state and redirecting to sign-in.
- **FR-011**: Frontend runtime configuration for the authentication provider, including `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`, API base URL, WebSocket base URL, and browser-exposed values MUST come from approved environment variables, with no hardcoded keys, API URLs, or secrets in source.
- **FR-012**: Auth tokens MUST NOT be logged to console output, rendered in the UI, included in production error messages, or exposed through persistent debug state.
- **FR-013**: Authentication pages MUST use a polished dark-theme-first visual design with a glass-style form surface, animated background, animated logo entry, and smooth route-to-route transitions.
- **FR-014**: Authentication forms MUST perform real-time validation and display field-specific messages.
- **FR-015**: Password entry controls MUST display a visual strength indicator and reject passwords below the project policy of at least 8 characters with at least one uppercase letter, one lowercase letter, one number, and one special character.
- **FR-016**: Social login placeholders for Google and GitHub MUST be present but non-functional, clearly indicating future availability.
- **FR-017**: The dashboard MUST show portfolio value with a compact trend visualization, active bot status indicators, recent alerts timeline, market overview cards, and quick actions for common workflows.
- **FR-018**: Bot status indicators MUST distinguish running, triggered, stopped, and unavailable states with consistent visual cues.
- **FR-019**: Alerts shown in dashboard or alerts workflows MUST distinguish severity levels with consistent visual cues.
- **FR-020**: The market page MUST provide a large chart workspace, timeframe selection, real-time price ticker, symbol search with autocomplete, and reorderable watchlist.
- **FR-021**: Market and dashboard chart previews MUST show meaningful loading, empty, error, and populated states.
- **FR-022**: Bot management MUST provide a step-by-step creation wizard covering strategy selection, parameter configuration, review summary, and creation outcome.
- **FR-023**: Bot management MUST show trailing stop and OCO price level context when available and a clear unavailable state when not available.
- **FR-024**: Bot management MUST show performance summary metrics and simulation history in a timeline view.
- **FR-025**: The application MUST provide a global theme provider that applies dark, light, or system theme classes to `document.documentElement` and persists the selected mode across page refreshes in local storage.
- **FR-026**: The application MUST provide toast notifications for alerts, bot events, successful actions, recoverable failures, and unexpected errors.
- **FR-027**: The application MUST provide a command palette accessible by keyboard shortcut for common navigation and actions.
- **FR-028**: The application MUST provide responsive mobile navigation that keeps primary routes reachable without horizontal scrolling.
- **FR-029**: Data-loading regions MUST use skeleton loading states instead of spinner-only feedback.
- **FR-030**: The application MUST provide recoverable error boundary pages with retry and navigation actions.
- **FR-031**: The application MUST provide breadcrumb navigation for nested or multi-step workflows.
- **FR-032**: Settings MUST allow users to view and update profile details including full name, avatar, and risk level where supported.
- **FR-033**: Settings MUST show API credentials in masked form only and provide rotate and delete actions with confirmation when supported.
- **FR-034**: Settings MUST allow users to manage notification preferences.
- **FR-035**: Settings MUST provide the UI control for changing the global theme preference defined by FR-025.
- **FR-036**: Settings MUST show connected exchange status and distinguish connected, disconnected, error, and unavailable states.
- **FR-037**: All protected workflows MUST provide explicit loading, empty, unauthorized, validation-error, network-error, and retry states where applicable.
- **FR-038**: The implementation MUST use the established frontend component system for new UI elements to maintain consistent behavior, accessibility, spacing, and theming.
- **FR-039**: The feature MUST be mobile responsive across authentication, dashboard, market, bot, alerts, settings, profile, and error states.
- **FR-040**: The feature MUST include validation evidence covering authentication flows, protected-route behavior, token-expiry handling, responsive layout, and primary P2 UI workflows.
- **FR-041**: All frontend HTTP API calls MUST use the shared application request layer, and all frontend WebSocket subscriptions MUST use the shared WebSocket client layer, so authentication, error normalization, loading states, retry behavior, token-expiry handling, and connection-state handling are consistent.

### Key Entities *(include if feature involves data)*

- **Anonymous Visitor**: A person who can access public authentication pages but cannot access protected trading workflows.
- **Authenticated User**: A signed-in user with identity, session status, profile details, preferences, and access to protected workflows.
- **Authentication Session**: The user's active access state, including remembered-session preference, active storage adapter, storage migration behavior, expiry behavior, logout cleanup, and current-user resolution.
- **Registration Request**: Account creation input containing email, password, confirmed password, full name, and terms acceptance.
- **Password Reset Request**: A recovery request initiated by email and completed through a reset callback.
- **User Profile**: Editable user-facing profile details such as full name, avatar, and risk level.
- **User Preference**: Stored presentation and notification choices, including theme and notification toggles.
- **Credential Display**: Masked exchange or API credential metadata with status and supported management actions.
- **Dashboard Summary**: Aggregated portfolio, bot, alert, market, and quick-action state for the authenticated landing view.
- **Watchlist Item**: A symbol selected by the user for quick access, ordering, and market monitoring.
- **Bot Draft**: In-progress bot creation state across strategy, parameter, review, and creation steps.
- **Bot Performance Summary**: Read-only metrics and timeline events describing a bot or simulation run.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: At least 95% of test users can sign in or register and reach the authenticated workspace in under 2 minutes.
- **SC-002**: Anonymous or expired-session users are redirected to sign-in within 2 seconds of requesting a protected page, without protected content flashing first.
- **SC-003**: 100% of authentication forms show field-specific validation feedback before or immediately after submission.
- **SC-004**: Password reset requests and password update attempts show either confirmation or a recoverable error within 10 seconds.
- **SC-005**: 100% of protected workflows tested show meaningful loading, empty, unauthorized, validation-error, network-error, and retry states where applicable.
- **SC-006**: The dashboard, market, bot, alerts, settings, and authentication pages remain usable at 360px mobile width and common desktop widths without horizontal scrolling.
- **SC-007**: Users can complete the bot creation wizard through review and creation outcome in under 5 minutes during validation.
- **SC-008**: Theme preference persists across refreshes in 100% of validation attempts.
- **SC-009**: Production validation shows no auth tokens in console logs, visible UI, persisted debug output, or captured error messages.
- **SC-010**: At least 90% of validation participants can locate profile, notification, theme, credential, and connected-exchange settings without external instructions.

## Assumptions

- Strategy A is selected: frontend authentication uses the existing managed authentication provider directly, and the backend continues to verify the resulting JWT for protected API requests.
- New backend proxy authentication endpoints are out of scope unless planning proves the direct provider flow cannot satisfy login, registration, password reset, or session refresh requirements.
- Backend live-trading behavior remains out of scope; this feature must not enable live trading.
- Public social login buttons are placeholders only and must not initiate real Google or GitHub authentication.
- Settings and profile controls persist data where existing authenticated profile, credential, preference, or exchange-status support exists; unsupported actions must show clear unavailable states rather than fake success.
- Existing market, bot, alert, and dashboard endpoints are reused where available; missing data sources must surface clear unavailable states until a later backend feature supplies them.
- Password policy is the project-defined frontend policy of at least 8 characters with at least one uppercase letter, one lowercase letter, one number, and one special character; provider-side policy can be stricter but cannot weaken this baseline.
- Browser-exposed configuration is provided by environment variables before deployment or local verification.
