"""Static checks for the Phase D market contract migration."""

from __future__ import annotations

from pathlib import Path


MIGRATION = Path("src/db/005_market_phase_d_contracts.sql")


def test_phase_d_migration_file_exists():
    assert MIGRATION.exists()


def test_phase_d_migration_adds_credential_status_contract():
    sql = MIGRATION.read_text(encoding="utf-8")
    for column in (
        "enabled boolean not null default true",
        "connection_status text not null default 'unknown'",
        "last_checked_at timestamptz",
        "last_error_code text",
        "last_error_message text",
        "capabilities jsonb not null default '{}'::jsonb",
        "status_updated_at timestamptz",
    ):
        assert column in sql
    assert "credential_connection_status_check" in sql
    for status in (
        "unknown",
        "connected",
        "invalid",
        "timeout",
        "insufficient_permission",
        "disabled",
        "error",
    ):
        assert f"'{status}'" in sql


def test_phase_d_migration_creates_validation_events_with_rls():
    sql = MIGRATION.read_text(encoding="utf-8")
    assert "create table if not exists public.credential_validation_events" in sql
    assert "alter table public.credential_validation_events enable row level security" in sql
    assert "credential_validation_events_user_checked_idx" in sql
    assert "revoke insert, update, delete on public.credential_validation_events" in sql


def test_phase_d_migration_aligns_sandbox_orders_without_live_mode():
    sql = MIGRATION.read_text(encoding="utf-8")
    for column in (
        "source text not null default 'binance_testnet'",
        "account_mode text not null default 'sandbox'",
        "credential_id uuid",
        "orig_qty numeric(38, 18)",
        "executed_qty numeric(38, 18)",
        "cumulative_quote_qty numeric(38, 18)",
        "quote_order_qty numeric(38, 18)",
        "time_in_force text",
    ):
        assert column in sql
    assert "orders_no_live_mode_check" in sql
    assert "check (mode in ('paper', 'testnet'))" in sql
    assert "orders_user_created_at_idx" in sql


def test_phase_d_migration_creates_order_fills_and_status_events():
    sql = MIGRATION.read_text(encoding="utf-8")
    assert "create table if not exists public.order_fills" in sql
    assert "create table if not exists public.order_status_events" in sql
    assert "alter table public.order_fills enable row level security" in sql
    assert "alter table public.order_status_events enable row level security" in sql
    assert "order_status_events_event_type_check" in sql
    for event_type in (
        "submitted",
        "accepted",
        "filled",
        "partially_filled",
        "rejected",
        "cancelled",
        "failed",
    ):
        assert f"'{event_type}'" in sql


def test_phase_d_migration_extends_assets_for_trading_rules():
    sql = MIGRATION.read_text(encoding="utf-8")
    for column in (
        "display_name text",
        "status text not null default 'TRADING'",
        "icon_key text",
        "base_precision integer",
        "quote_precision integer",
        "min_quantity numeric(38, 18)",
        "min_notional numeric(38, 18)",
        "step_size numeric(38, 18)",
        "tick_size numeric(38, 18)",
        "supported_intervals text[] not null default '{}'::text[]",
        "supported_order_types text[] not null default '{}'::text[]",
        "funding_supported boolean not null default false",
        "funding_support_state text not null default 'unsupported'",
    ):
        assert column in sql
    assert "assets_funding_support_state_check" in sql
