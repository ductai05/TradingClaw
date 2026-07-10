import { z } from 'zod'

export const BotStatusSchema = z.enum(['active', 'triggered', 'stopped'])

export const SimulationStatusSchema = z.enum(['RUNNING', 'TRIGGERED', 'STOPPED'])
export const SimulationTypeSchema = z.enum(['trailing_stop', 'oco'])
export const RuntimeStateSchema = z.record(z.string(), z.unknown())
export const SimulationConfigSchema = z.record(z.string(), z.unknown())

export const BotAlertSchema = z.object({
  alert_id: z.string(),
  simulation_id: z.string(),
  alert_type: z.string(),
  trigger_price: z.string(),
  tick: z.object({
    symbol: z.string(),
    price: z.string(),
    timestamp: z.string(),
  }),
  metadata: z.record(z.string(), z.unknown()),
  mode: z.string(),
  created_at: z.string(),
})

export const OrderExecutionSchema = z.object({
  status: z.enum(['SUBMITTED', 'FAILED', 'BLOCKED']),
  idempotency_key: z.string(),
  sandbox_order_id: z.string().nullable(),
  client_order_id: z.string(),
  failure_code: z.string().nullable(),
  failure_message: z.string().nullable(),
  triggered_leg: z.string(),
  updated_at: z.string(),
})

export const ExecutionIntentSchema = z.object({
  enabled: z.boolean(),
  side: z.string().nullable().optional(),
  type: z.string().nullable().optional(),
  quantity: z.string().nullable().optional(),
  quote_order_qty: z.string().nullable().optional(),
  price: z.string().nullable().optional(),
  time_in_force: z.string().nullable().optional(),
})

export const BotSimulationSchema = z.object({
  simulation_id: z.string(),
  user_id: z.string(),
  simulation_type: SimulationTypeSchema,
  symbol: z.string(),
  config: SimulationConfigSchema,
  status: SimulationStatusSchema,
  runtime_state: RuntimeStateSchema,
  execution_intent: ExecutionIntentSchema,
  order_execution: OrderExecutionSchema.nullable(),
  alerts: z.array(BotAlertSchema),
  last_tick_at: z.string().nullable(),
  created_at: z.string(),
  updated_at: z.string(),
})

export const TickResponseSchema = z.object({
  simulation_id: z.string(),
  status: SimulationStatusSchema,
  runtime_state: RuntimeStateSchema,
  alert: BotAlertSchema.nullable(),
  tick_processed: z.boolean(),
  order_execution: OrderExecutionSchema.nullable(),
})

export const StopResponseSchema = z.object({
  simulation_id: z.string(),
  status: SimulationStatusSchema,
  message: z.string(),
})

export const BotSchema = z.object({
  id: z.string(),
  name: z.string(),
  symbol: z.string(),
  strategy: z.string(),
  status: BotStatusSchema,
  alertCount: z.number(),
  lastTickAt: z.string().nullable(),
  createdAt: z.string(),
  simulation: BotSimulationSchema,
})

export type BotStatus = z.infer<typeof BotStatusSchema>
export type BotSimulation = z.infer<typeof BotSimulationSchema>
export type BotAlert = z.infer<typeof BotAlertSchema>
export type TickResponse = z.infer<typeof TickResponseSchema>
export type StopResponse = z.infer<typeof StopResponseSchema>
export type Bot = z.infer<typeof BotSchema>

export interface CreateSimulationInput {
  simulation_type: 'trailing_stop' | 'oco'
  symbol: string
  config:
    | { entry_price: string; trailing_distance: string }
    | { entry_price: string; take_profit_price: string; stop_loss_price: string }
}

export interface TickInput {
  symbol: string
  price: string
  timestamp: string
}
