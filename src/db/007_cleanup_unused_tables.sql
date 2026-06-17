-- Cleanup unused database tables.

drop table if exists
  public.api_usage_logs,
  public.market_data_snapshots,
  public.smart_orders,
  public.smart_order_events,
  public.portfolio_balances,
  public.balances,
  public.audit_logs,
  public.assets,
  public.market_sentiment,
  public.signals,
  public.signal_explanations,
  public.quota_config,
  public.semantic_cache,
  public.system_logs
cascade;

