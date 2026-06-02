import { beforeEach, describe, expect, it } from "vitest"

import { apiClient } from "@/lib/api-client"
import { API_ENDPOINTS } from "@/lib/api-contracts"
import { NormalizedApiError } from "@/lib/api-errors"
import { installApiMock, restoreApiMock } from "@/test/api-test-utils"
import {
  createBotSimulation,
  getBotSimulation,
  listBotSimulations,
  mapBotSimulationDto,
  mapBotSimulationErrorStatus,
  mapBotSimulationListDto,
  retryBotSimulation,
} from "./bot-simulations-api"

const simulationDto = {
  alerts: [],
  config: { entry_price: "50000.00", trailing_distance: "2000.00" },
  created_at: "2026-06-02T00:00:00.000Z",
  execution_intent: { enabled: false },
  last_tick_at: null,
  order_execution: null,
  runtime_state: { peak_price: "50000.00" },
  simulation_id: "sim-1",
  simulation_type: "trailing_stop",
  status: "RUNNING",
  symbol: "BTCUSDT",
  updated_at: "2026-06-02T00:00:00.000Z",
  user_id: "user-1",
}

describe("bot-simulations-api", () => {
  beforeEach(() => {
    restoreApiMock()
  })

  it("maps simulation DTOs into persisted bot view models", () => {
    expect(mapBotSimulationDto(simulationDto)).toMatchObject({
      alertCount: 0,
      id: "sim-1",
      name: "BTCUSDT Trailing Stop",
      status: "active",
      symbol: "BTCUSDT",
    })
    expect(mapBotSimulationListDto([simulationDto])).toHaveLength(1)
  })

  it("calls list, create, status refresh, and retry through the shared API client", async () => {
    const seenRequests: Array<{ body?: unknown; method?: string; url?: string }> = []
    installApiMock((config) => {
      seenRequests.push({ body: config.data ? JSON.parse(String(config.data)) : undefined, method: config.method, url: config.url })
      return config.method === "get" && config.url === API_ENDPOINTS.botSimulations
        ? [simulationDto]
        : simulationDto
    })

    await expect(listBotSimulations()).resolves.toHaveLength(1)
    await expect(getBotSimulation("sim-1")).resolves.toMatchObject({ id: "sim-1" })
    await expect(retryBotSimulation("sim-1")).resolves.toMatchObject({ id: "sim-1" })
    await expect(
      createBotSimulation({
        config: { entry_price: "50000.00", trailing_distance: "2000.00" },
        simulation_type: "trailing_stop",
        symbol: "BTCUSDT",
      }),
    ).resolves.toMatchObject({ id: "sim-1" })

    expect(seenRequests.map((request) => [request.method, request.url])).toEqual([
      ["get", API_ENDPOINTS.botSimulations],
      ["get", `${API_ENDPOINTS.botSimulations}/sim-1`],
      ["get", `${API_ENDPOINTS.botSimulations}/sim-1`],
      ["post", API_ENDPOINTS.botSimulations],
    ])
    expect(apiClient.defaults.adapter).not.toBeNull()
  })

  it("classifies validation and network failures for protected workflow states", () => {
    expect(
      mapBotSimulationErrorStatus(
        new NormalizedApiError({
          code: "validation_error",
          message: "Invalid simulation.",
          retryable: false,
          status: 422,
        }),
      ),
    ).toBe("validation-error")
    expect(
      mapBotSimulationErrorStatus(
        new NormalizedApiError({
          code: "network_error",
          message: "Backend unreachable.",
          retryable: true,
        }),
      ),
    ).toBe("network-error")
  })
})
