import { z } from "zod"

import type { CreateSimulationInput } from "@/types/bot"
import type { BotDraft, BotWizardStep, PriceLevel, SimulationEvent } from "./types"

export const defaultBotDraft: BotDraft = {
  strategy: "trailing_stop",
  symbol: "BTCUSDT",
  entryPrice: "50000.00",
  trailingDistance: "2000.00",
  takeProfitPrice: "55000.00",
  stopLossPrice: "48000.00",
}

const positivePrice = z.string().trim().refine((value) => Number(value) > 0, "Enter a positive price.")

export const botStrategyStepSchema = z.object({
  strategy: z.enum(["trailing_stop", "oco"]),
  symbol: z.string().trim().min(3, "Symbol is required.").transform((value) => value.toUpperCase()),
})

export const botParametersStepSchema = z
  .object({
    strategy: z.enum(["trailing_stop", "oco"]),
    entryPrice: positivePrice,
    trailingDistance: z.string(),
    takeProfitPrice: z.string(),
    stopLossPrice: z.string(),
  })
  .superRefine((value, context) => {
    if (value.strategy === "trailing_stop" && Number(value.trailingDistance) <= 0) {
      context.addIssue({
        code: "custom",
        path: ["trailingDistance"],
        message: "Trailing distance must be positive.",
      })
    }
    if (value.strategy === "oco") {
      if (Number(value.takeProfitPrice) <= Number(value.entryPrice)) {
        context.addIssue({
          code: "custom",
          path: ["takeProfitPrice"],
          message: "Take profit must be above entry.",
        })
      }
      if (Number(value.stopLossPrice) >= Number(value.entryPrice)) {
        context.addIssue({
          code: "custom",
          path: ["stopLossPrice"],
          message: "Stop loss must be below entry.",
        })
      }
    }
  })

export function nextWizardStep(step: BotWizardStep): BotWizardStep {
  if (step === "strategy") return "parameters"
  if (step === "parameters") return "review"
  if (step === "review") return "result"
  return "result"
}

export function previousWizardStep(step: BotWizardStep): BotWizardStep {
  if (step === "review") return "parameters"
  if (step === "parameters") return "strategy"
  return "strategy"
}

export function toCreateSimulationInput(draft: BotDraft): CreateSimulationInput {
  if (draft.strategy === "trailing_stop") {
    return {
      simulation_type: "trailing_stop",
      symbol: draft.symbol.toUpperCase(),
      config: {
        entry_price: draft.entryPrice,
        trailing_distance: draft.trailingDistance,
      },
    }
  }

  return {
    simulation_type: "oco",
    symbol: draft.symbol.toUpperCase(),
    config: {
      entry_price: draft.entryPrice,
      take_profit_price: draft.takeProfitPrice,
      stop_loss_price: draft.stopLossPrice,
    },
  }
}

export function priceLevelsForDraft(draft: BotDraft): PriceLevel[] {
  if (draft.strategy === "trailing_stop") {
    return [
      { label: "Entry", value: draft.entryPrice, tone: "entry" },
      { label: "Trail", value: draft.trailingDistance, tone: "risk" },
    ]
  }
  return [
    { label: "Entry", value: draft.entryPrice, tone: "entry" },
    { label: "Take profit", value: draft.takeProfitPrice, tone: "profit" },
    { label: "Stop loss", value: draft.stopLossPrice, tone: "risk" },
  ]
}

export function simulationEventsFromAlerts(alerts: { alert_id: string; alert_type: string; created_at: string; trigger_price: string }[]): SimulationEvent[] {
  return alerts.map((alert) => ({
    id: alert.alert_id,
    label: alert.alert_type.replaceAll("_", " "),
    timestamp: alert.created_at,
    detail: `Triggered at ${alert.trigger_price}`,
  }))
}
