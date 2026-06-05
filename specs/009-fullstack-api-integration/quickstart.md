# Quickstart: Full-Stack API Integration

This quickstart defines the expected local verification flow for the unified backend and frontend integration.

## 1. Create the Unified Branch

Implementation status:

- Working branch: `009-fullstack-api-integration`.
- Final unified merge target: `develop`.
- `origin/feat/backend` is already an ancestor of the integration branch.
- `origin/feat/frontend` was merged into `009-fullstack-api-integration` after backend work.
- Shared-file resolution preserved `src/apps`, `src/db`, `src/web`, backend docs, and safety defaults.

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
| Bots | `GET /api/v1/bots/simulations`, `POST /api/v1/bots/simulations`, `GET /api/v1/bots/simulations/{id}`, `POST /api/v1/bots/simulations/{id}/ticks`, `POST /api/v1/bots/simulations/{id}/stop` |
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

Implementation evidence recorded on 2026-06-01:

- Branch and merge: `009-fullstack-api-integration`; final target `develop`; backend incorporated before frontend; frontend merge commit `c115527`.
- Backend tests: `python -m pytest src/apps/tests/ -v` passed, 266 passed, 1 skipped, 2 warnings.
- Security tests: `python -m pytest src/apps/tests/security/test_secret_hygiene.py -v` passed, 2 passed.
- Frontend dependencies: `npm install` in `src/web` completed from `package-lock.json`.
- Frontend build: `cd src/web; npm run build` passed.
- Static scans: `git diff --check` passed; conflict-marker scan found no markers; forbidden `backend/app` and `backend/migrations` directories were absent.
- Safety scan: `LIVE_TRADING_ENABLED=false` remains in `.env.example` and `src/apps/core/config.py`.
- Mock mode: normal `.env.development`, `.env.production`, and root `.env.example` set `VITE_ENABLE_MOCKS=false`; `.env.mock` is the explicit opt-in mock mode.
- Browser smoke: backend `http://localhost:8000` and frontend `http://localhost:5173` started; topbar showed `Real backend mode`; dashboard requested `/api/v1/monitor/status` and `/api/v1/monitor/alerts?limit=5` and rendered unauthorized states without mocks; market requested `/api/v1/market-data/binance/ticker/BTCUSDT` and `/api/v1/market-data/binance/ohlcv/BTCUSDT`, both 200, and showed `stream open`; bots requested `GET /api/v1/bots/simulations` and `POST /api/v1/bots/simulations` and rendered unauthorized states without mocks; alerts requested `/api/v1/monitor/alerts?limit=50` and `/api/v1/monitor/alerts?limit=10` and rendered unauthorized states without mocks.
