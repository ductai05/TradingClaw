# Research: AI / LLM Settings

## Decision: Implement a frontend-only Settings tab

**Rationale**: The goal explicitly forbids new backend Python APIs. Existing Settings code already supports tab navigation and component-based tab content.

**Alternatives considered**: Adding backend LLM endpoints was rejected by scope. Refactoring Settings into a new router or shell was rejected because Tier 2 tasks run in parallel and this task must avoid unrelated Settings changes.

## Decision: Treat LLM provider credential saves as a backend gap state

**Rationale**: `src/apps/api/routes/credentials.py` defines `ALLOWED_EXCHANGES = ("binance", "binance_testnet")`, and `src/db/004_vndirect_purge_and_llm_token_logs.sql` constrains `exchange_credentials.exchange_name` to those values. Provider names such as `openai`, `anthropic`, `google`, `groq`, and `ollama` would return validation errors.

**Alternatives considered**: Persisting real keys in browser storage was rejected by secret-handling requirements. Adding providers to backend validation was rejected by scope. Hiding the save button was rejected because the UI should expose the future workflow and report the constraint clearly.

## Decision: Use mock usage data and empty states for usage dashboard and log

**Rationale**: `llm_token_logs` exists as a backend storage source, but no read endpoint is available in current frontend contracts. The goal allows mock data with TODO markers and graceful empty states.

**Alternatives considered**: Direct Supabase reads were rejected because frontend data access must use shared client boundaries and no exposed database access should be added. Polling was rejected by the goal.

## Decision: Use a small local usage table instead of DataTable

**Rationale**: `docs/design/ui-layout.md` lists DataTable as missing, and the UI redesign branch may be separate. A local table keeps the feature independently shippable and merge-compatible.

**Alternatives considered**: Adding a shared DataTable was rejected as an unrelated UI abstraction. Using a list-only layout was rejected because the goal requires a usage log table.

## Decision: Keep charting minimal

**Rationale**: `lightweight-charts` exists, but this feature only needs budget utilization and dashboard cards. A simple accessible utilization bar satisfies the goal without adding chart complexity.

**Alternatives considered**: Adding a cost chart was considered optional and deferred because the goal allows simple accessible visualization when a chart component is not already established for this view.
