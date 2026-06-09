"""Static checks for the Phase F4 ML result persistence migration."""

from __future__ import annotations

from pathlib import Path


MIGRATION = Path("src/db/006_ml_result_persistence.sql")
ML_TABLES = (
    "ml_model_runs",
    "ml_forecasts",
    "ml_sentiment_results",
    "ml_anomaly_events",
)


def _sql() -> str:
    return MIGRATION.read_text(encoding="utf-8")


def test_ml_result_persistence_migration_file_exists():
    assert MIGRATION.exists()


def test_ml_model_runs_table_fields_constraints_and_indexes():
    sql = _sql()
    assert "create table if not exists public.ml_model_runs" in sql
    for column in (
        "id uuid primary key default gen_random_uuid()",
        "user_id uuid references auth.users(id) on delete cascade",
        "visibility text not null",
        "model_family text not null",
        "model_name text",
        "model_version text",
        "status text not null",
        "latency_ms integer",
        "request_hash text not null",
        "input_summary jsonb not null default '{}'::jsonb",
        "output_summary jsonb not null default '{}'::jsonb",
        "safe_metadata jsonb not null default '{}'::jsonb",
        "generated_at timestamptz not null default now()",
        "expires_at timestamptz",
        "retention_policy text not null default 'ml_result_default'",
        "retention_expires_at timestamptz",
    ):
        assert column in sql
    for constraint in (
        "ml_model_runs_visibility_user_check",
        "ml_model_runs_model_family_check",
        "ml_model_runs_status_check",
        "ml_model_runs_request_hash_check",
        "ml_model_runs_input_summary_check",
        "ml_model_runs_output_summary_check",
    ):
        assert constraint in sql
    for model_family in ("kronos", "finbert", "isolation_forest"):
        assert f"'{model_family}'" in sql
    for status in (
        "success",
        "unavailable",
        "timeout",
        "invalid_request",
        "model_error",
        "upstream_error",
        "degraded",
    ):
        assert f"'{status}'" in sql
    for index in (
        "ml_model_runs_user_generated_idx",
        "ml_model_runs_model_generated_idx",
        "ml_model_runs_visibility_model_generated_idx",
        "ml_model_runs_request_hash_idx",
        "ml_model_runs_expires_idx",
        "ml_model_runs_retention_expires_idx",
    ):
        assert index in sql


def test_ml_forecasts_table_fields_constraints_and_indexes():
    sql = _sql()
    assert "create table if not exists public.ml_forecasts" in sql
    for column in (
        "model_run_id uuid not null references public.ml_model_runs(id)",
        "symbol text not null",
        "timeframe text not null",
        "horizon integer not null",
        "forecast_points jsonb not null default '[]'::jsonb",
        "confidence_bands jsonb",
        "source_candle_window jsonb not null default '{}'::jsonb",
        "advisory text not null default 'not_trading_advice'",
        "expires_at timestamptz not null",
        "retention_policy text not null default 'kronos_forecast_90d'",
    ):
        assert column in sql
    for constraint in (
        "ml_forecasts_visibility_user_check",
        "ml_forecasts_timeframe_check",
        "ml_forecasts_horizon_check",
        "ml_forecasts_points_check",
        "ml_forecasts_source_window_check",
        "ml_forecasts_advisory_check",
    ):
        assert constraint in sql
    assert "check (advisory = 'not_trading_advice')" in sql
    for index in (
        "ml_forecasts_model_run_idx",
        "ml_forecasts_symbol_timeframe_generated_idx",
        "ml_forecasts_user_symbol_timeframe_generated_idx",
        "ml_forecasts_expires_idx",
        "ml_forecasts_retention_expires_idx",
    ):
        assert index in sql


def test_ml_sentiment_results_store_hashes_and_sanitized_metadata_only():
    sql = _sql()
    lower_sql = sql.lower()
    assert "create table if not exists public.ml_sentiment_results" in sql
    for column in (
        "source_type text not null",
        "source_reference text not null",
        "source_provider text",
        "source_published_at timestamptz",
        "source_url_hash text",
        "sanitized_title text",
        "sanitized_snippet text",
        "text_hash text not null",
        "label text not null",
        "score numeric",
        "confidence numeric",
        "probabilities jsonb not null default '{}'::jsonb",
        "raw_text_stored boolean not null default false",
        "retention_policy text not null default 'finbert_sentiment_90d'",
        "retention_expires_at timestamptz not null",
    ):
        assert column in sql
    for constraint in (
        "ml_sentiment_results_visibility_user_check",
        "ml_sentiment_results_source_type_check",
        "ml_sentiment_results_text_hash_check",
        "ml_sentiment_results_label_check",
        "ml_sentiment_results_raw_text_stored_check",
        "ml_sentiment_results_snippet_length_check",
    ):
        assert constraint in sql
    for source_type in (
        "news_article",
        "market_update",
        "operator_seed",
        "user_private_note",
        "external_reference",
    ):
        assert f"'{source_type}'" in sql
    for label in ("positive", "negative", "neutral", "unknown"):
        assert f"'{label}'" in sql
    assert "check (raw_text_stored = false)" in sql
    for forbidden_column in (
        "raw_" + "finbert_text",
        "raw_text " + "text",
        "prompt_" + "text",
        "completion_" + "text",
        "request_" + "headers",
        "upstream_" + "payload",
    ):
        assert forbidden_column not in lower_sql
    for index in (
        "ml_sentiment_results_model_run_idx",
        "ml_sentiment_results_symbol_generated_idx",
        "ml_sentiment_results_source_generated_idx",
        "ml_sentiment_results_user_generated_idx",
        "ml_sentiment_results_text_hash_model_run_idx",
        "ml_sentiment_results_retention_expires_idx",
    ):
        assert index in sql


def test_ml_anomaly_events_table_fields_constraints_and_indexes():
    sql = _sql()
    assert "create table if not exists public.ml_anomaly_events" in sql
    for column in (
        "model_run_id uuid not null references public.ml_model_runs(id)",
        "symbol text not null",
        "timeframe text not null",
        "anomaly_score numeric",
        "threshold numeric",
        "is_anomaly boolean not null",
        "severity text not null default 'unknown'",
        "source_feature_window jsonb not null default '{}'::jsonb",
        "retention_policy text not null default 'isolation_forest_anomaly_90d'",
    ):
        assert column in sql
    for constraint in (
        "ml_anomaly_events_visibility_user_check",
        "ml_anomaly_events_timeframe_check",
        "ml_anomaly_events_severity_check",
        "ml_anomaly_events_source_window_check",
    ):
        assert constraint in sql
    for severity in ("low", "medium", "high", "unknown"):
        assert f"'{severity}'" in sql
    for index in (
        "ml_anomaly_events_model_run_idx",
        "ml_anomaly_events_symbol_timeframe_generated_idx",
        "ml_anomaly_events_user_symbol_generated_idx",
        "ml_anomaly_events_severity_generated_idx",
        "ml_anomaly_events_expires_idx",
        "ml_anomaly_events_retention_expires_idx",
    ):
        assert index in sql


def test_ml_tables_enable_rls_with_public_and_owner_read_policies():
    sql = _sql()
    for table in ML_TABLES:
        assert f"alter table public.{table} enable row level security" in sql
    for policy_name in (
        "Authenticated read public ml model runs",
        "Users read their own private ml model runs",
        "Authenticated read public ml forecasts",
        "Users read their own private ml forecasts",
        "Authenticated read public ml sentiment",
        "Users read their own private ml sentiment",
        "Authenticated read public ml anomalies",
        "Users read their own private ml anomalies",
    ):
        assert policy_name in sql
    assert "visibility = 'public_market' and user_id is null" in sql
    assert "visibility = 'user_private' and (select auth.uid()) = user_id" in sql


def test_ml_tables_restrict_browser_writes_and_support_service_role_writes():
    sql = _sql()
    for table in ML_TABLES:
        assert f"grant select on public.{table} to authenticated" in sql
        assert f"grant select, insert, update, delete on public.{table}" in sql
        assert "to service_role" in sql
        assert f"revoke all on public.{table} from anon" in sql
        assert f"revoke insert, update, delete on public.{table}" in sql
        assert "from authenticated" in sql


def test_ml_migration_has_no_secret_values_raw_payloads_or_live_enablement():
    lower_sql = _sql().lower()
    for forbidden in (
        "ml_service_api_key",
        "ml_service_base_url",
        "vite_",
        "api_key",
        "secret_key",
        "access_token",
        "refresh_token",
        "provider_key",
        "exchange_key",
        "begin private key",
        "live_trading_enabled" + "=true",
        "mode = " + "'live'",
        "full upstream",
    ):
        assert forbidden not in lower_sql
