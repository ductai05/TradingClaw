# TradingClaw
SE4AI-TradingClaw: AI agents analyze stock markets and financial transactions.

Contributors:
- Đinh Đức Tài - 23122013
- Đinh Đức Anh Khoa - 23122001
- Nguyễn Lê Hoàng Trung - 23122004
- Mai Đức Minh Huy - 23122008
- Lê Hoàng Minh Huy - 230122033

Course: CSC10011 - Software Engineering for Artificial Intelligence, AI23@HCMUS, VNUHCM

## Backend

FastAPI backend lives in `backend/` and includes Supabase JWT auth, profile CRUD, encrypted exchange credentials with audit metadata, Binance/VNDirect market data, portfolio sync snapshots, WebSocket ticker polling, smart-order alerts, guarded paper/testnet order records, monitor/tutor agent outputs, and LLM usage cost tracking.

Smoke test commands:

```bash
cd backend
cp .env.example .env
pytest
python -c "from app.main import app; print(len(app.routes))"
uvicorn app.main:app --reload
```

Apply `backend/migrations/001_backend_tables.sql` to Supabase before using persistence-backed APIs.
