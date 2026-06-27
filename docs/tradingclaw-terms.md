# TradingClaw Policy

## Application Policy

TradingClaw is a research, portfolio monitoring, and trading automation workspace. Users remain responsible for exchange account security, credential permissions, and every trading decision.

- Do not enter service-role keys, private backend keys, wallet seed phrases, or exchange master credentials into browser forms.
- Use exchange API keys with the narrowest permissions available.
- Disable withdrawal permissions for credentials used with TradingClaw.
- Review all bot and signal output before acting.
- Report suspicious account activity immediately and rotate affected credentials at the exchange.

## Account And Data Handling

TradingClaw stores only the account and configuration data required for the active workflow. Browser storage is reserved for approved UI preferences and auth session persistence selected by the remember-me option.

- Auth tokens, passwords, exchange secrets, provider keys, and ML service keys must not be logged, copied into screenshots, or saved as plain browser preferences.
- Reset links should be opened only in a trusted browser session.
- Expired or unexpected reset links should be replaced through the forgot-password flow.

## Trading Safety

Real-money trading is disabled by default. Implementation work must keep `LIVE_TRADING_ENABLED=false` as the default and use sandbox, Testnet, dry-run, or paper-trading mode unless a separate reviewed live-trading plan is approved.
