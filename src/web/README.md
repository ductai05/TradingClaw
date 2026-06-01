# TradingClaw Web

React, TypeScript, and Vite frontend for the local TradingClaw full-stack app.

## Normal Local Runtime

Normal development calls the real FastAPI backend. Start the backend first:

```powershell
uvicorn src.apps.main:app --reload --host 0.0.0.0 --port 8000
```

Then start the frontend:

```powershell
Set-Location src/web
npm install
npm run dev
```

Default local runtime values:

```env
VITE_ENABLE_MOCKS=false
VITE_API_URL=http://localhost:8000/api/v1
VITE_WS_URL=ws://localhost:8000/ws/market
```

## Explicit Mock Mode

MSW handlers remain available for isolated visual or test-style runs only:

```powershell
Set-Location src/web
npm run dev -- --mode mock
```

`src/web/.env.mock` sets `VITE_ENABLE_MOCKS=true`. Backend outage in normal
development does not enable mocks automatically.

## Validation

```powershell
Set-Location src/web
npm run build
```
