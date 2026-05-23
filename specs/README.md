# Feature specs (`docs/specs/`)

This folder contains **feature specifications** (Spec Kit): `spec.md`, `plan.md`, `tasks.md`, and checklists, organized by feature branch (`001-...`, `002-...`).

| Folder | Description |
|--------|-------------|
| [`001-update-documentation/`](001-update-documentation/spec.md) | Updates the documentation set: SAD, OpenAPI, test plan, and charter. |
| [`002-backend-docs-migration/`](002-backend-docs-migration/spec.md) | Migrates and reorganizes backend documentation to the new structure under `docs/backend/` and archives legacy files. |
| [`003-backend-foundation/`](003-backend-foundation/spec.md) | Sets up the FastAPI project under `src/apps`, including user profiles, encrypted exchange credentials, and LangGraph agent result ingestion endpoints. |
| [`004-market-data-websocket/`](004-market-data-websocket/spec.md) | Implements the Binance and VNDirect REST connectors, along with real-time WebSocket tick streaming and fallback mechanisms. |


Workflow: `/speckit-specify` -> `/speckit-plan` -> `/speckit-tasks` -> `/speckit-implement`. Current path configuration: [`.specify/feature.json`](../../.specify/feature.json).

Stable design documentation for architecture, API, and NFRs lives in the parent [`docs/`](../README.md) folder.
