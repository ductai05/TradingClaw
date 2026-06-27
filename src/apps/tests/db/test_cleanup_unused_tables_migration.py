"""Static checks for the database cleanup migration."""

from __future__ import annotations

from pathlib import Path


MIGRATION = Path("src/db/007_cleanup_unused_tables.sql")


def test_cleanup_migration_file_exists():
    assert MIGRATION.exists()


def test_cleanup_migration_drops_unused_tables():
    sql = MIGRATION.read_text(encoding="utf-8")
    assert "drop table if exists" in sql
    for table in (
        "api_usage_logs",
        "market_data_snapshots",
        "smart_orders",
        "smart_order_events",
        "portfolio_balances",
        "balances",
        "audit_logs",
        "assets",
        "market_sentiment",
        "signals",
        "signal_explanations",
        "quota_config",
        "semantic_cache",
        "system_logs",
    ):
        assert f"public.{table}" in sql
