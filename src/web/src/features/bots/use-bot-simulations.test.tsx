import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { cleanup, render, screen, waitFor } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it } from "vitest"

import { API_ENDPOINTS } from "@/lib/api-contracts"
import { NormalizedApiError } from "@/lib/api-errors"
import { installApiMock, restoreApiMock } from "@/test/api-test-utils"
import { useBotSimulations, useCreateBotSimulation } from "./use-bot-simulations"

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

function createTestClient() {
  return new QueryClient({
    defaultOptions: {
      mutations: { retry: false },
      queries: { retry: false },
    },
  })
}

function Probe() {
  const query = useBotSimulations()
  const create = useCreateBotSimulation()

  return (
    <div>
      <div data-testid="query-state">
        {query.isError ? "error" : query.data ? "ready" : "loading"}
      </div>
      <div data-testid="count">{query.data?.length ?? 0}</div>
      <button
        type="button"
        onClick={() =>
          create.mutate({
            config: { entry_price: "50000.00", trailing_distance: "2000.00" },
            simulation_type: "trailing_stop",
            symbol: "BTCUSDT",
          })
        }
      >
        Create
      </button>
    </div>
  )
}

function renderProbe() {
  return render(
    <QueryClientProvider client={createTestClient()}>
      <Probe />
    </QueryClientProvider>,
  )
}

describe("bot simulation hooks", () => {
  beforeEach(() => {
    restoreApiMock()
  })

  afterEach(() => {
    cleanup()
    restoreApiMock()
  })

  it("keeps list retry disabled and refreshes simulations after create", async () => {
    let created = false
    installApiMock((config) => {
      if (config.method === "post" && config.url === API_ENDPOINTS.botSimulations) {
        created = true
        return simulationDto
      }
      return created ? [simulationDto] : []
    })

    renderProbe()

    await waitFor(() => expect(screen.getByTestId("query-state").textContent).toBe("ready"))
    screen.getByRole("button", { name: "Create" }).click()

    await waitFor(() => expect(screen.getByTestId("count").textContent).toBe("1"))
  })

  it("exposes normalized backend failures", async () => {
    installApiMock((config) => {
      if (config.url === API_ENDPOINTS.botSimulations) {
        throw new NormalizedApiError({
          code: "network_error",
          message: "Bot backend unreachable.",
          retryable: true,
        })
      }
      return []
    })

    renderProbe()

    await waitFor(() => expect(screen.getByTestId("query-state").textContent).toBe("error"))
  })
})
