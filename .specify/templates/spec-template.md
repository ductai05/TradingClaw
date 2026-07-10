# Feature Specification: [FEATURE NAME]

**Feature Branch**: `[###-feature-name]`

**Created**: [DATE]

**Status**: Draft

**Input**: User description: "$ARGUMENTS"

## User Scenarios & Testing *(mandatory)*

<!--
  IMPORTANT: User stories must be prioritized by user value and independently
  testable. A single implemented story should deliver a demonstrable slice.

  For backend features, every story must identify the independent test path.
  HTTP stories must include how request and response models are verified through
  FastAPI OpenAPI documentation.
-->

### User Story 1 - [Brief Title] (Priority: P1)

[Describe this user journey in plain language]

**Why this priority**: [Explain the value and why it has this priority level]

**Independent Test**: [Describe how this can be tested independently, including unit tests and OpenAPI checks for HTTP behavior]

**Acceptance Scenarios**:

1. **Given** [initial state], **When** [action], **Then** [expected outcome]
2. **Given** [initial state], **When** [action], **Then** [expected outcome]

---

### User Story 2 - [Brief Title] (Priority: P2)

[Describe this user journey in plain language]

**Why this priority**: [Explain the value and why it has this priority level]

**Independent Test**: [Describe how this can be tested independently]

**Acceptance Scenarios**:

1. **Given** [initial state], **When** [action], **Then** [expected outcome]

---

### User Story 3 - [Brief Title] (Priority: P3)

[Describe this user journey in plain language]

**Why this priority**: [Explain the value and why it has this priority level]

**Independent Test**: [Describe how this can be tested independently]

**Acceptance Scenarios**:

1. **Given** [initial state], **When** [action], **Then** [expected outcome]

---

[Add more user stories as needed, each with an assigned priority]

### Edge Cases

<!--
  ACTION REQUIRED: Include safety, security, validation, and failure cases.
  Backend trading features must explicitly address:
  - LIVE_TRADING_ENABLED=false default behavior
  - sandbox, dry-run, or paper-trading boundaries before any live behavior
  - no raw secrets in responses, logs, source code, demos, or collections
  - provider outage and no unsafe fallback behavior

  Frontend features must explicitly address:
  - frontend application code remains under src/web/src
  - Supabase keys, API URLs, WebSocket URLs, and secrets come from VITE_* env vars
  - auth tokens are not logged in production builds
  - API failure, unauthorized, loading, empty, and retry states
-->

- What happens when [boundary condition]?
- How does system handle [error scenario]?

## Requirements *(mandatory)*

<!--
  ACTION REQUIRED: Requirements must be testable and unambiguous.

  Backend features must include requirements for:
  - application code under src/apps
  - database scripts under src/db, or an explicit "no database changes" statement
  - LIVE_TRADING_ENABLED=false preserved by default
  - no raw secret exposure in source, responses, logs, docs, demos, or collections
  - comprehensive unit tests
  - FastAPI OpenAPI request and response documentation for HTTP endpoints
  - docs/backend updates
  - demo or minimal runnable example

  Frontend features must include requirements for:
  - application code under src/web/src
  - VITE_* configuration for Supabase, API, WebSocket, or other exposed values
  - shared API client usage for all API calls
  - proper loading and error states
  - shadcn/ui, Radix UI, and TailwindCSS component usage
-->

### Functional Requirements

- **FR-001**: System MUST [specific capability, e.g., "allow users to create accounts"]
- **FR-002**: System MUST [specific capability, e.g., "validate email addresses"]
- **FR-003**: Users MUST be able to [key interaction, e.g., "reset their password"]
- **FR-004**: System MUST [data requirement, e.g., "persist user preferences"]
- **FR-005**: System MUST [behavior, e.g., "log security-relevant events without raw secrets"]

*Example of marking unclear requirements:*

- **FR-006**: System MUST authenticate users via [NEEDS CLARIFICATION: auth method not specified - email/password, SSO, OAuth?]
- **FR-007**: System MUST retain user data for [NEEDS CLARIFICATION: retention period not specified]

### Key Entities *(include if feature involves data)*

- **[Entity 1]**: [What it represents, key attributes without implementation]
- **[Entity 2]**: [What it represents, relationships to other entities]

## Success Criteria *(mandatory)*

<!--
  ACTION REQUIRED: Define measurable, user-focused outcomes.
  Include criteria proving tests, OpenAPI docs, backend docs, and demos are
  complete for backend features. Include criteria proving frontend build or
  tests, loading states, error states, and shared API client usage for frontend
  features.
-->

### Measurable Outcomes

- **SC-001**: [Measurable metric, e.g., "Users can complete account creation in under 2 minutes"]
- **SC-002**: [Measurable metric, e.g., "System handles 1000 concurrent users without degradation"]
- **SC-003**: [User satisfaction metric, e.g., "90% of users successfully complete primary task on first attempt"]
- **SC-004**: [Business metric, e.g., "Reduce support tickets related to [X] by 50%"]

## Assumptions

<!--
  ACTION REQUIRED: Document reasonable defaults and dependencies.
  For backend work, state whether database changes are required, whether live
  trading is out of scope, and what external services are mocked in unit tests.
  For frontend work, state the default VITE_* API and WebSocket URLs, whether
  MSW/mock mode is in scope, and which existing shared client and UI components
  are reused.
-->

- [Assumption about target users, e.g., "Users have stable internet connectivity"]
- [Assumption about scope boundaries, e.g., "Mobile support is out of scope for v1"]
- [Assumption about data/environment, e.g., "Existing authentication system will be reused"]
- [Dependency on existing system/service, e.g., "Requires access to the existing user profile API"]
