"""Static checks for the RiskGuard psychology-log migration (008)."""

from __future__ import annotations

from pathlib import Path


MIGRATION = Path("src/db/008_user_psychology_logs.sql")


def _sql() -> str:
    return MIGRATION.read_text(encoding="utf-8")


def test_migration_file_exists():
    assert MIGRATION.exists()


def test_user_psychology_logs_table_fields_and_constraints():
    sql = _sql()
    assert "create table if not exists public.user_psychology_logs" in sql
    for column in (
        "id uuid primary key default gen_random_uuid()",
        "user_id uuid not null references auth.users(id) on delete cascade",
        "emotion text not null",
        "flag text",
        "order_ids uuid[] not null default '{}'",
        "emotion_score numeric",
        "overridden boolean not null default false",
        "notes text",
        "created_at timestamptz not null default now()",
    ):
        assert column in sql
    for constraint in (
        "user_psychology_logs_emotion_check",
        "user_psychology_logs_flag_check",
        "user_psychology_logs_emotion_score_check",
    ):
        assert constraint in sql
    for emotion in ("greedy", "frustrated", "fearful", "confident", "neutral"):
        assert f"'{emotion}'" in sql
    for flag in ("fomo", "revenge", "behavioral"):
        assert f"'{flag}'" in sql


def test_user_psychology_logs_indexes():
    sql = _sql()
    for index in (
        "user_psychology_logs_user_idx",
        "user_psychology_logs_user_flag_idx",
    ):
        assert index in sql
    assert "(user_id, created_at desc)" in sql


def test_user_psychology_logs_rls_owner_only_read():
    sql = _sql()
    assert "alter table public.user_psychology_logs enable row level security" in sql
    assert "Users read their own psychology logs" in sql
    assert "(select auth.uid()) = user_id" in sql


def test_user_psychology_logs_restricts_browser_writes():
    sql = _sql()
    assert "grant select on public.user_psychology_logs to authenticated" in sql
    assert (
        "grant select, insert, update, delete on public.user_psychology_logs to service_role"
        in sql
    )
    assert "revoke all on public.user_psychology_logs from anon" in sql
    assert (
        "revoke insert, update, delete on public.user_psychology_logs from authenticated"
        in sql
    )


def test_migration_has_no_secrets():
    lower_sql = _sql().lower()
    for forbidden in (
        "api_key",
        "secret_key",
        "access_token",
        "refresh_token",
        "begin private key",
    ):
        assert forbidden not in lower_sql
