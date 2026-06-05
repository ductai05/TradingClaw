"""Static checks for the provider purge and LLM log migration."""

from __future__ import annotations

from pathlib import Path


_RETIRED_PROVIDER = "vn" + "direct"
MIGRATION = Path(f"src/db/004_{_RETIRED_PROVIDER}_purge_and_llm_token_logs.sql")


def test_migration_prunes_retired_provider_rows_before_constraints():
    sql = MIGRATION.read_text(encoding="utf-8")
    for table in (
        "exchange_credentials",
        "market_data_snapshots",
        "smart_orders",
        "portfolio_balances",
        "portfolio_snapshots",
        "orders",
        "balances",
        "assets",
    ):
        assert f"delete from public.{table}" in sql
    assert _RETIRED_PROVIDER in sql


def test_migration_tightens_exchange_constraints():
    sql = MIGRATION.read_text(encoding="utf-8")
    assert "exchange_credentials_exchange_name_check" in sql
    assert "check (exchange_name in ('binance', 'binance_testnet'))" in sql
    assert "check (exchange in ('binance', 'binance_testnet'))" in sql


def test_migration_creates_llm_token_logs_table():
    sql = MIGRATION.read_text(encoding="utf-8")
    assert "create table if not exists public.llm_token_logs" in sql
    for column in (
        "id uuid primary key",
        "user_id uuid",
        "model_name text not null",
        "prompt_tokens integer not null",
        "completion_tokens integer not null",
        "total_tokens integer not null",
        "cost numeric(18, 10) not null",
        "timestamp timestamptz not null",
    ):
        assert column in sql
