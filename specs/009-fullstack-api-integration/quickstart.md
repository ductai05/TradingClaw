# Quickstart: Full-Stack API Integration

This quickstart defines the expected local verification flow for the unified backend and frontend integration.

## 1. Create the Unified Branch

```powershell
git fetch origin
git switch main
git pull --ff-only
git switch -c develop
git merge --no-ff origin/feat/backend
git merge --no-ff origin/feat/frontend
```

Conflict rules:

- Keep backend code under `src/apps`.
- Keep database SQL under `src/db`.
- Keep frontend code under `src/web`.
- Preserve `.env.example` backend safety defaults.
- Preserve frontend package files and `src/web/src/lib` helper files from the frontend branch.
- Do not commit raw secrets.

## 2. Configure Backend

Copy the root environment template:

```powershell
Copy-Item .env.example .env
```

Required safety values:

```env
LIVE_TRADING_ENABLED=false
CORS_ORIGINS=http://localhost:5173
```

Fill local Supabase and encryption values in `.env`. Do not commit `.env`.

## 3. Configure Frontend

Normal local development should use the real backend:

```env
VITE_ENABLE_MOCKS=false
VITE_API_URL=http://localhost:8000/api/v1
VITE_WS_URL=ws://localhost:8000/ws/market
```

Use `VITE_ENABLE_MOCKS=true` only in explicit test or storybook-style modes.

## 4. Run Backend

```powershell
python -m pytest src/apps/tests/ -v
uvicorn src.apps.main:app --reload --host 0.0.0.0 --port 8000
```

Manual checks:

```powershell
Invoke-WebRequest http://localhost:8000/health
Invoke-WebRequest http://localhost:8000/docs
```

## 5. Run Frontend

```powershell
Set-Location src/web
npm install
npm run dev
```

Open:

```text
http://localhost:5173
```

## 6. Verify Real Backend Calls

Use browser developer tools network inspection.

Expected behavior:

| Screen | Expected backend traffic |
| --- | --- |
| Dashboard | `GET http://localhost:8000/api/v1/monitor/status`, `GET http://localhost:8000/api/v1/monitor/alerts` |
| Market | `GET http://localhost:8000/api/v1/market-data/binance/ticker/BTCUSDT`, `ws://localhost:8000/ws/market/BTCUSDT` |
| Bots | `POST /api/v1/bots/simulations`, `GET /api/v1/bots/simulations/{id}`, `POST /api/v1/bots/simulations/{id}/ticks`, `POST /api/v1/bots/simulations/{id}/stop` |
| Alerts | `GET http://localhost:8000/api/v1/monitor/alerts?limit=...` |

No normal local request should be intercepted by MSW.

## 7. Verify Failure States

Stop the backend while the frontend is running.

Expected behavior:

- Dashboard exits loading and shows a recoverable backend error.
- Market shows disconnected or unavailable state.
- Bots show auth, network, or backend unavailable errors.
- Alerts show a recoverable backend error.
- The UI does not switch to mock data automatically.

## 8. Final Validation

From repository root:

```powershell
python -m pytest src/apps/tests/ -v
python -m pytest src/apps/tests/security/test_secret_hygiene.py -v
rg -n "LIVE_TRADING_ENABLED" src/apps/core/config.py .env.example docs/backend
git diff --name-only
git diff --check
```

From `src/web`:

```powershell
npm run build
```

If backend routes or CORS behavior changed, also verify:

```powershell
python -m pytest src/apps/tests/core/test_app_config.py -v
python -m pytest src/apps/tests/api/ -v
```

## 9. Evidence Summary

Before implementation is complete, record:

- Branch base and merge order.
- Conflict resolutions for shared files.
- Files changed.
- Backend tests run.
- Frontend build result.
- Real API and WebSocket verification result.
- Mock activation mode result.
- Confirmation that no secrets were committed and live trading remains disabled.
