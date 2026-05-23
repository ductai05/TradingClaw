<!--
SYNC IMPACT REPORT
- Version change: N/A -> 1.0.0
- Modified principles: Replaced all template placeholders with concrete TradingClaw Backend principles.
- Added sections: Core Principles (I to VI), Technical Constraints & Security, Development Workflow & Quality Gates, Governance.
- Removed sections: None.
- Templates requiring updates:
  - .specify/templates/plan-template.md (✅ aligned)
  - .specify/templates/spec-template.md (✅ aligned)
  - .specify/templates/tasks-template.md (✅ aligned)
- Follow-up TODOs: None.
-->

# TradingClaw Backend Constitution

## Core Principles

### I. Backend Code Isolation
All backend code MUST be implemented under the `src/apps` directory. Developers MUST NOT recreate the old `backend/app` directory layout or use `backend/migrations` under any circumstances.

### II. Documentation Source of Truth
The folder `docs/backend/` is the single source of truth for backend design, endpoints, configurations, and procedures. Legacy backend documentation (archived under `docs/backend-legacy/`) is for historical reference only. Technical specifications and documentation MUST be updated immediately following implementation.

### III. Rigorous Test and Demo Discipline
Every backend implementation phase or feature MUST include comprehensive unit tests and a demo or minimal runnable example. Demo procedures and commands must be kept up-to-date in `docs/backend/testing/demo-guide.md`.

### IV. Credential and Secret Security
Never hardcode API keys, secret keys, JWT secrets, Fernet keys, or exchange credentials. Direct database access to `exchange_credentials` via Supabase client role keys is restricted, and raw credentials or API secrets MUST never be exposed in HTTP/WebSocket responses.

### V. Trading Safety and Dry Runs
Real trading must be disabled by default. The configuration variable `LIVE_TRADING_ENABLED` MUST default to `false`. Use dry-run or paper-trading mode before executing any live logic, and block real order execution unless explicitly enabled and configured.

### VI. Isolated Unit Testing
External exchange APIs (e.g., Binance, VNDirect) MUST be mocked in unit tests using adapter interfaces or transport mocks (`httpx.MockTransport`). No real external network calls are allowed in unit tests to ensure offline reliability and deterministic execution.

## Technical Constraints & Security

- **Language & Runtime**: Python 3.12+; FastAPI as the web application framework.
- **Credential Storage**: Exchange credentials must be encrypted using Fernet (AES-256-GCM) prior to database persistence.
- **Observability**: Structured logs and tracing metrics must be emitted for errors, WebSocket lifecycles, and backend service operations.

## Development Workflow & Quality Gates

The `speckit` feature lifecycle consists of:
1. **Specify**: Generate or update feature specification.
2. **Plan**: Formulate the implementation plan, ensuring a "Constitution Check" is performed.
3. **Tasks**: Generate a checklist of tasks organized by user stories.
4. **Implement**: Implement sequentially, writing tests first and ensuring they pass.
5. **Verify**: Run full test suites, measure coverage (target: >= 80%), and update documents.

## Governance

- **Amendment Procedure**: Amendments to this constitution must be documented, versioned, and agreed upon by the engineering team.
- **Versioning Policy**: The constitution version follows semantic versioning:
  - *MAJOR*: Incompatible principle changes or removals.
  - *MINOR*: Additions of new principles or sections.
  - *PATCH*: Clarifications, wording changes, and refinements.
- **Compliance Review**: All proposed code changes must be audited against this constitution during code review gates.

**Version**: 1.0.0 | **Ratified**: 2026-05-23 | **Last Amended**: 2026-05-23
