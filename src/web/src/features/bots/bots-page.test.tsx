import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { cleanup, render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { API_ENDPOINTS } from "@/lib/api-contracts"
import { NormalizedApiError } from "@/lib/api-errors"
import { installApiMock, restoreApiMock } from "@/test/api-test-utils"
import Bots from "."

vi.mock("@/components/shared/toast-events", () => ({
  notifyBotCreated: vi.fn(),
  notifyBotCreateFailed: vi.fn(),
  notifyBotPendingEvaluation: vi.fn(),
  notifyBotRetry: vi.fn(),
  notifyBotValidationWarning: vi.fn(),
}))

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

function simulationDtoFor(overrides: Partial<typeof simulationDto>) {
  return {
    ...simulationDto,
    config: { ...simulationDto.config },
    execution_intent: { ...simulationDto.execution_intent },
    runtime_state: { ...simulationDto.runtime_state },
    ...overrides,
  }
}

function renderBots() {
  return render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { mutations: { retry: false }, queries: { retry: false } } })}>
      <Bots />
    </QueryClientProvider>,
  )
}

async function createDefaultBot() {
  const user = userEvent.setup()
  await user.click(await screen.findByRole("button", { name: /Create Bot/i }))
  expect(screen.getByRole("dialog", { name: /create bot/i })).toBeDefined()
  await user.click(screen.getByRole("button", { name: "Continue" }))
  await user.click(screen.getByRole("button", { name: "Continue" }))
  await user.click(screen.getByRole("button", { name: /^Create bot$/i }))
}

describe("Bots page", () => {
  beforeEach(() => {
    restoreApiMock()
  })

  afterEach(() => {
    cleanup()
    restoreApiMock()
  })

  it("refreshes persisted simulations after creating a backend bot", async () => {
    let created = false
    installApiMock((config) => {
      if (config.method === "post" && config.url === API_ENDPOINTS.botSimulations) {
        created = true
        return simulationDto
      }
      return created ? [simulationDto] : []
    })

    renderBots()

    expect(await screen.findByText("No simulations yet")).toBeDefined()
    await createDefaultBot()

    await waitFor(() =>
      expect(screen.getAllByText("BTCUSDT Trailing Stop").length).toBeGreaterThan(0),
    )
  })

  it("opens and closes the create bot modal from the page header", async () => {
    installApiMock(() => [])
    const user = userEvent.setup()
    renderBots()

    expect(await screen.findByText("No simulations yet")).toBeDefined()
    await user.click(screen.getByRole("button", { name: /Create Bot/i }))

    const dialog = screen.getByRole("dialog", { name: /create bot/i })
    expect(dialog).toBeDefined()
    expect(screen.getAllByText("Strategy").length).toBeGreaterThan(0)
    expect(screen.getByText("Parameters")).toBeDefined()
    expect(screen.getByText("Review")).toBeDefined()
    expect(screen.getByText("Result")).toBeDefined()
    expect(screen.getByText(/Step 1 of 4/i)).toBeDefined()

    await user.keyboard("{Escape}")

    await waitFor(() => expect(screen.queryByRole("dialog", { name: /create bot/i })).toBeNull())
  })

  it("keeps wizard validation inside the modal", async () => {
    installApiMock(() => [])
    const user = userEvent.setup()
    renderBots()

    await user.click(await screen.findByRole("button", { name: /Create Bot/i }))
    await user.click(screen.getByRole("button", { name: "Continue" }))
    await user.clear(await screen.findByLabelText("Allocation %"))
    await user.click(screen.getByRole("button", { name: "Continue" }))

    expect(await screen.findByText("Allocation must be between 1 and 100.")).toBeDefined()
    expect(screen.getByRole("dialog", { name: /create bot/i })).toBeDefined()
  })

  it("renders retry for failed simulation lists without blocking the wizard", async () => {
    let failed = true
    installApiMock((config) => {
      if (config.method === "get" && config.url === API_ENDPOINTS.botSimulations && failed) {
        failed = false
        throw new NormalizedApiError({
          code: "network_error",
          message: "Bot backend unreachable.",
          retryable: true,
        })
      }
      return []
    })

    renderBots()

    expect(await screen.findByText("Bot simulations unavailable")).toBeDefined()
    expect(screen.getByRole("button", { name: /Create Bot/i })).toBeDefined()
    await userEvent.click(screen.getByRole("button", { name: /retry/i }))

    await waitFor(() => expect(screen.getByText("No simulations yet")).toBeDefined())
  })

  it("filters bots correctly when clicking status badges", async () => {
    installApiMock(() => [
      simulationDtoFor({ simulation_id: "sim-btc", status: "RUNNING", symbol: "BTCUSDT" }),
      simulationDtoFor({
        simulation_id: "sim-eth",
        simulation_type: "oco",
        status: "TRIGGERED",
        symbol: "ETHUSDT",
      }),
      simulationDtoFor({ simulation_id: "sim-sol", status: "STOPPED", symbol: "SOLUSDT" }),
    ])

    const user = userEvent.setup()
    renderBots()

    // Verify initial rendering of counts and bots
    expect(await screen.findByText(/Running: 1/i)).toBeDefined()
    expect(screen.getByText(/Trigger: 1/i)).toBeDefined()
    expect(screen.getByText(/Stop: 1/i)).toBeDefined()

    expect(screen.getByText("BTCUSDT Trailing Stop")).toBeDefined()
    expect(screen.getByText("ETHUSDT OCO")).toBeDefined()
    expect(screen.getByText("SOLUSDT Trailing Stop")).toBeDefined()

    // Click Running badge to filter to running bots
    await user.click(screen.getByText(/Running: 1/i))

    expect(screen.getByText("BTCUSDT Trailing Stop")).toBeDefined()
    expect(screen.queryByText("ETHUSDT OCO")).toBeNull()
    expect(screen.queryByText("SOLUSDT Trailing Stop")).toBeNull()

    // Click Running badge again to clear filter
    await user.click(screen.getByText(/Running: 1/i))

    expect(screen.getByText("BTCUSDT Trailing Stop")).toBeDefined()
    expect(screen.getByText("ETHUSDT OCO")).toBeDefined()
    expect(screen.getByText("SOLUSDT Trailing Stop")).toBeDefined()
  })

  it("shows a filtered empty state when no bots match the selected status", async () => {
    installApiMock(() => [
      simulationDtoFor({ simulation_id: "sim-btc", status: "RUNNING", symbol: "BTCUSDT" }),
    ])

    const user = userEvent.setup()
    renderBots()

    expect(await screen.findByText("BTCUSDT Trailing Stop")).toBeDefined()
    expect(screen.getByText(/Trigger: 0/i)).toBeDefined()

    // Click Trigger badge
    await user.click(screen.getByText(/Trigger: 0/i))

    expect(screen.getByText("No bots match your filters")).toBeDefined()
  })
})
