import { describe, expect, it } from "vitest"

import {
  botParametersStepSchema,
  botStrategyStepSchema,
  defaultBotDraft,
  nextWizardStep,
  toCreateSimulationInput,
} from "./bot-wizard"

describe("bot wizard helpers", () => {
  it("validates and normalizes strategy values", () => {
    const result = botStrategyStepSchema.safeParse({
      strategy: "trailing_stop",
      symbol: "btcusdt",
    })

    expect(result.success && result.data.symbol).toBe("BTCUSDT")
  })

  it("rejects invalid OCO price relationships", () => {
    const result = botParametersStepSchema.safeParse({
      ...defaultBotDraft,
      strategy: "oco",
      takeProfitPrice: "49000",
      stopLossPrice: "51000",
    })

    expect(result.success).toBe(false)
  })

  it("transitions through the wizard and builds API input", () => {
    expect(nextWizardStep("strategy")).toBe("parameters")
    expect(toCreateSimulationInput(defaultBotDraft)).toEqual({
      simulation_type: "trailing_stop",
      symbol: "BTCUSDT",
      config: {
        entry_price: "50000.00",
        trailing_distance: "2000.00",
      },
    })
  })
})
