-- Allow separate Binance Spot Testnet credentials.
-- Forward-only migration. Keeps mainnet and VNDirect namespaces intact.

do $$
declare
  constraint_name text;
begin
  select con.conname
    into constraint_name
  from pg_constraint con
  join pg_class rel on rel.oid = con.conrelid
  join pg_namespace nsp on nsp.oid = rel.relnamespace
  where nsp.nspname = 'public'
    and rel.relname = 'exchange_credentials'
    and con.contype = 'c'
    and pg_get_constraintdef(con.oid) like '%exchange_name%'
  limit 1;

  if constraint_name is not null then
    execute format(
      'alter table public.exchange_credentials drop constraint %I',
      constraint_name
    );
  end if;
end $$;

alter table public.exchange_credentials
  add constraint exchange_credentials_exchange_name_check
  check (exchange_name in ('binance', 'vndirect', 'binance_testnet'));
