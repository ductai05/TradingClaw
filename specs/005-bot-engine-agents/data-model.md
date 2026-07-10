# Data Model: Bot Engine Simulation, Monitor Agent API & Tutor Agent API

**Input**: Feature specification from `specs/005-bot-engine-agents/spec.md`

## Entities

### SimulationType (Enum)
- `trailing_stop` — Trailing stop simulation
- `oco` — One-Cancels-Other simulation

### SimulationStatus (Enum)
- `RUNNING` — Accepting ticks, evaluating conditions
- `TRIGGERED` — Alert fired, terminal state
- `STOPPED` — Manually stopped, terminal state

### AlertType (Enum)
- `trailing_stop_triggered` — Trailing stop threshold crossed
- `take_profit_triggered` — OCO take-profit threshold crossed
- `stop_loss_triggered` — OCO stop-loss threshold crossed

### TrailingStopConfig
| Field | Type | Constraints |
| --- | --- | --- |
| entry_price | str (Decimal) | Required, > 0 |
| trailing_distance | str (Decimal) | Required, > 0 |

### OCOConfig
| Field | Type | Constraints |
| --- | --- | --- |
| entry_price | str (Decimal) | Required, > 0 |
| take_profit_price | str (Decimal) | Required, > 0 |
| stop_loss_price | str (Decimal) | Required, > 0 |

**Validation**: `take_profit_price > stop_loss_price` (FR-015)

### TickInput
| Field | Type | Constraints |
| --- | --- | --- |
| symbol | str | Required, non-empty |
| price | str (Decimal) | Required, > 0 |
| timestamp | datetime | Required |

### Alert
| Field | Type | Constraints |
| --- | --- | --- |
| alert_id | UUID | Auto-generated |
| simulation_id | UUID | FK to Simulation |
| alert_type | AlertType | Required |
| trigger_price | str | Price that triggered the alert |
| tick | TickInput | The tick that caused the trigger |
| metadata | dict | Type-specific data (peak_price, trailing_distance, etc.) |
| mode | str | Always `"simulation"` in Phase 3A |
| created_at | datetime | Auto-generated |

### TrailingStopState (Runtime)
| Field | Type | Initial Value |
| --- | --- | --- |
| peak_price | Decimal | entry_price |
| triggered | bool | False |

### OCOState (Runtime)
| Field | Type | Initial Value |
| --- | --- | --- |
| triggered_side | str or None | None |

### Simulation
| Field | Type | Constraints |
| --- | --- | --- |
| simulation_id | UUID | Auto-generated |
| user_id | UUID | From JWT auth |
| simulation_type | SimulationType | Required |
| symbol | str | Required |
| config | TrailingStopConfig or OCOConfig | Type-discriminated |
| status | SimulationStatus | Initial: RUNNING |
| runtime_state | TrailingStopState or OCOState | Type-specific |
| alerts | list[Alert] | Initially empty |
| created_at | datetime | Auto-generated |
| updated_at | datetime | Updated on each tick |

### MonitorStatus (Read-Only View)
| Field | Type |
| --- | --- |
| total_simulations | int |
| running | int |
| triggered | int |
| stopped | int |
| components | dict[str, str] |
| timestamp | datetime |

### TutorRequest
| Field | Type | Constraints |
| --- | --- | --- |
| topic | str | Required, one of: trailing_stop, oco, alert, limitations |
| alert_id | UUID or None | Required when topic = "alert" |

### TutorExplanation
| Field | Type |
| --- | --- |
| topic | str |
| explanation | str |
| parameters | dict or None |

## State Transitions

```
Simulation Lifecycle:

  CREATE → RUNNING
                ├── TICK (condition not met) → RUNNING (updated peak_price / state)
                ├── TICK (condition met) → TRIGGERED (alert emitted, terminal)
                └── STOP → STOPPED (terminal)

  TRIGGERED ──→ TICK ignored (no state change)
  STOPPED ────→ TICK ignored (no state change)
```

## Storage

All entities are stored in-memory via `SimulationStore` (Python dict). No database tables, no migrations, no Supabase persistence. State is lost on server restart by design.
