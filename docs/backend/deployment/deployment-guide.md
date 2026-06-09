# Deployment Guide — TradingClaw Backend

## Docker Setup

```dockerfile
FROM python:3.12-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY src/ src/
CMD ["uvicorn", "src.apps.main:app", "--host", "0.0.0.0", "--port", "8000"]
```

## Render Deployment Configuration

- **Build Command**: `pip install -r requirements.txt`
- **Start Command**: `uvicorn src.apps.main:app --host 0.0.0.0 --port $PORT`
- **Environment**: Python 3.12
- **Health Check Path**: `/health`

## Environment Parity

All environments use the **same codebase** — only environment variables differ:

| Environment | `ENVIRONMENT` | `LIVE_TRADING_ENABLED` | `SUPABASE_URL` |
| --- | --- | --- | --- |
| Development | `development` | `false` | Local Supabase |
| Staging | `staging` | `false` | Staging Supabase |
| Production | `production` | `false` (explicit opt-in) | Production Supabase |

See [`environment-variables.md`](environment-variables.md) for the full configuration reference.

## Health Check Endpoint

```
GET /health → 200 OK
```

Response:

```json
{
  "status": "healthy",
  "version": "1.0.0",
  "environment": "production"
}
```

## Zero-Downtime Deploy Strategy

1. New container starts alongside the existing one
2. Health check passes on the new container
3. Traffic is routed to the new container
4. Old container is drained and stopped

## Related NFRs

- **NFR-DEP-01**: Docker-based deployment
- **NFR-DEP-02**: Health check endpoint
- **NFR-DEP-03**: Environment parity
- **NFR-DEP-04**: Zero-downtime deployments

## Unit Test References

- `src/apps/tests/api/test_health_routes.py`

## Demo Procedure

1. Build Docker image: `docker build -t tradingclaw-backend .`
2. Run container: `docker run -p 8000:8000 --env-file .env tradingclaw-backend`
3. Verify health: `curl http://localhost:8000/health`
4. Verify API docs: open `http://localhost:8000/docs`
