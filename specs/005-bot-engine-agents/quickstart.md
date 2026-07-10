# Quickstart: Bot Engine Simulation, Monitor Agent & Tutor Agent

## Prerequisites

1. Backend running: `uvicorn src.apps.main:app --reload`
2. Valid Supabase JWT (see Phase 1 demo guide)

## Try It

```bash
# Set your JWT
export JWT="<your_supabase_jwt>"

# 1. Create a trailing stop simulation
curl -X POST http://localhost:8000/api/v1/bots/simulations \
  -H "Authorization: Bearer ${JWT}" \
  -H "Content-Type: application/json" \
  -d '{"simulation_type":"trailing_stop","symbol":"BTCUSDT","config":{"entry_price":"50000.00","trailing_distance":"2000.00"}}'

# Save the simulation_id from the response
export SIM_ID="<simulation_id>"

# 2. Send rising ticks (peak tracks upward)
curl -X POST http://localhost:8000/api/v1/bots/simulations/${SIM_ID}/ticks \
  -H "Authorization: Bearer ${JWT}" \
  -H "Content-Type: application/json" \
  -d '{"symbol":"BTCUSDT","price":"52000.00","timestamp":"2026-05-23T15:00:01Z"}'

curl -X POST http://localhost:8000/api/v1/bots/simulations/${SIM_ID}/ticks \
  -H "Authorization: Bearer ${JWT}" \
  -H "Content-Type: application/json" \
  -d '{"symbol":"BTCUSDT","price":"53000.00","timestamp":"2026-05-23T15:00:02Z"}'

# 3. Send a falling tick that triggers the stop (53000 - 2000 = 51000 threshold)
curl -X POST http://localhost:8000/api/v1/bots/simulations/${SIM_ID}/ticks \
  -H "Authorization: Bearer ${JWT}" \
  -H "Content-Type: application/json" \
  -d '{"symbol":"BTCUSDT","price":"50900.00","timestamp":"2026-05-23T15:00:03Z"}'

# 4. Check the simulation state
curl http://localhost:8000/api/v1/bots/simulations/${SIM_ID} \
  -H "Authorization: Bearer ${JWT}"

# 5. Check monitor status
curl http://localhost:8000/api/v1/monitor/status \
  -H "Authorization: Bearer ${JWT}"

# 6. Check monitor alerts
curl http://localhost:8000/api/v1/monitor/alerts \
  -H "Authorization: Bearer ${JWT}"

# 7. Ask the tutor to explain trailing stops
curl -X POST http://localhost:8000/api/v1/tutor/explain \
  -H "Authorization: Bearer ${JWT}" \
  -H "Content-Type: application/json" \
  -d '{"topic":"trailing_stop"}'

# 8. Ask the tutor to explain a specific alert
curl -X POST http://localhost:8000/api/v1/tutor/explain \
  -H "Authorization: Bearer ${JWT}" \
  -H "Content-Type: application/json" \
  -d '{"topic":"alert","alert_id":"<alert_id_from_step_3>"}'
```
