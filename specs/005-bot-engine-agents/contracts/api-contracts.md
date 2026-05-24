# API Contracts: Bot Engine Simulation, Monitor Agent API & Tutor Agent API

**Input**: Feature specification from `specs/005-bot-engine-agents/spec.md`

---

## Bot Engine Simulation API

### POST /api/v1/bots/simulations — Create Simulation

**Auth**: Supabase JWT (`get_current_user`)

**Request Body**:
```json
{
  "simulation_type": "trailing_stop",
  "symbol": "BTCUSDT",
  "config": {
    "entry_price": "50000.00",
    "trailing_distance": "2000.00"
  }
}
```

OCO variant:
```json
{
  "simulation_type": "oco",
  "symbol": "BTCUSDT",
  "config": {
    "entry_price": "50000.00",
    "take_profit_price": "55000.00",
    "stop_loss_price": "48000.00"
  }
}
```

**Response 201**:
```json
{
  "simulation_id": "uuid-here",
  "user_id": "uuid-here",
  "simulation_type": "trailing_stop",
  "symbol": "BTCUSDT",
  "status": "RUNNING",
  "config": { "entry_price": "50000.00", "trailing_distance": "2000.00" },
  "alerts": [],
  "created_at": "2026-05-23T15:00:00Z"
}
```

**Errors**:
- `401` — Missing/invalid JWT
- `422` — Invalid config (negative price, OCO take_profit ≤ stop_loss, etc.)

---

### GET /api/v1/bots/simulations/{simulation_id} — Get Simulation

**Auth**: Supabase JWT

**Response 200**:
```json
{
  "simulation_id": "uuid-here",
  "user_id": "uuid-here",
  "simulation_type": "trailing_stop",
  "symbol": "BTCUSDT",
  "status": "RUNNING",
  "config": { "entry_price": "50000.00", "trailing_distance": "2000.00" },
  "runtime_state": { "peak_price": "53000.00", "triggered": false },
  "alerts": [],
  "created_at": "2026-05-23T15:00:00Z",
  "updated_at": "2026-05-23T15:01:00Z"
}
```

**Errors**:
- `401` — Missing/invalid JWT
- `404` — Simulation not found or belongs to another user

---

### POST /api/v1/bots/simulations/{simulation_id}/ticks — Process Tick

**Auth**: Supabase JWT

**Request Body**:
```json
{
  "symbol": "BTCUSDT",
  "price": "51000.00",
  "timestamp": "2026-05-23T15:00:05Z"
}
```

**Response 200** (no alert):
```json
{
  "simulation_id": "uuid-here",
  "status": "RUNNING",
  "runtime_state": { "peak_price": "53000.00", "triggered": false },
  "alert": null,
  "tick_processed": true
}
```

**Response 200** (alert triggered):
```json
{
  "simulation_id": "uuid-here",
  "status": "TRIGGERED",
  "runtime_state": { "peak_price": "53000.00", "triggered": true },
  "alert": {
    "alert_id": "uuid-here",
    "alert_type": "trailing_stop_triggered",
    "trigger_price": "51000.00",
    "tick": { "symbol": "BTCUSDT", "price": "50900.00", "timestamp": "..." },
    "metadata": { "peak_price": "53000.00", "trailing_distance": "2000.00", "entry_price": "50000.00" },
    "mode": "simulation",
    "created_at": "2026-05-23T15:01:30Z"
  },
  "tick_processed": true
}
```

**Response 200** (terminal state — tick ignored):
```json
{
  "simulation_id": "uuid-here",
  "status": "TRIGGERED",
  "runtime_state": { "peak_price": "53000.00", "triggered": true },
  "alert": null,
  "tick_processed": false
}
```

**Errors**:
- `401` — Missing/invalid JWT
- `404` — Simulation not found
- `422` — Invalid tick (price ≤ 0, missing fields)

---

### POST /api/v1/bots/simulations/{simulation_id}/stop — Stop Simulation

**Auth**: Supabase JWT

**Response 200**:
```json
{
  "simulation_id": "uuid-here",
  "status": "STOPPED",
  "message": "Simulation stopped successfully"
}
```

**Errors**:
- `401` — Missing/invalid JWT
- `404` — Simulation not found
- `409` — Simulation already in terminal state (TRIGGERED or STOPPED)

---

## Monitor Agent API

### GET /api/v1/monitor/status — Runtime Status

**Auth**: Supabase JWT

**Response 200**:
```json
{
  "total_simulations": 5,
  "by_status": {
    "running": 2,
    "triggered": 2,
    "stopped": 1
  },
  "components": {
    "bot_engine": "healthy",
    "websocket_manager": "healthy",
    "backend": "healthy"
  },
  "timestamp": "2026-05-23T15:05:00Z"
}
```

---

### GET /api/v1/monitor/alerts — Recent Alerts

**Auth**: Supabase JWT

**Query Parameters**:
- `limit` (int, default 50, max 200) — Maximum alerts to return

**Response 200**:
```json
{
  "alerts": [
    {
      "alert_id": "uuid-here",
      "simulation_id": "uuid-here",
      "alert_type": "trailing_stop_triggered",
      "trigger_price": "51000.00",
      "tick": { "symbol": "BTCUSDT", "price": "50900.00", "timestamp": "..." },
      "metadata": { "peak_price": "53000.00", "trailing_distance": "2000.00" },
      "mode": "simulation",
      "created_at": "2026-05-23T15:01:30Z"
    }
  ],
  "total": 1,
  "limit": 50
}
```

---

## Tutor Agent API

### POST /api/v1/tutor/explain — Get Explanation

**Auth**: Supabase JWT

**Request Body**:
```json
{
  "topic": "trailing_stop",
  "alert_id": null
}
```

**Response 200** (topic explanation):
```json
{
  "topic": "trailing_stop",
  "explanation": "A trailing stop is a dynamic stop-loss mechanism...",
  "parameters": null
}
```

**Response 200** (alert-specific explanation):
```json
{
  "topic": "alert",
  "explanation": "This trailing stop alert was triggered because the price dropped to 50,900.00, which is below the peak price of 53,000.00 minus the trailing distance of 2,000.00 (threshold: 51,000.00)...",
  "parameters": {
    "alert_id": "uuid-here",
    "alert_type": "trailing_stop_triggered",
    "peak_price": "53000.00",
    "trailing_distance": "2000.00",
    "trigger_threshold": "51000.00",
    "trigger_price": "50900.00"
  }
}
```

**Errors**:
- `400` — Unknown topic (includes list of available topics)
- `401` — Missing/invalid JWT
- `404` — Alert not found (when topic = "alert" and alert_id is invalid)
- `422` — Missing alert_id when topic = "alert"
