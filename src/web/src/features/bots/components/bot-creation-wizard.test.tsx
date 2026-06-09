import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { cleanup, render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { API_ENDPOINTS } from "@/lib/api-contracts"
import { NormalizedApiError } from "@/lib/api-errors"
import { installApiMock, restoreApiMock } from "@/test/api-test-utils"
import { BotCreationWizard } from "./bot-creation-wizard"

const notifyBotCreatedMock = vi.hoisted(() => vi.fn())
const notifyBotCreateFailedMock = vi.hoisted(() => vi.fn())
const notifyBotPendingEvaluationMock = vi.hoisted(() => vi.fn())
const notifyBotRetryMock = vi.hoisted(() => vi.fn())
const notifyBotValidationWarningMock = vi.hoisted(() => vi.fn())

vi.mock("@/components/shared/toast-events", () => ({
  notifyBotCreated: notifyBotCreatedMock,
  notifyBotCreateFailed: notifyBotCreateFailedMock,
  notifyBotPendingEvaluation: notifyBotPendingEvaluationMock,
  notifyBotRetry: notifyBotRetryMock,
  notifyBotValidationWarning: notifyBotValidationWarningMock,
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

function renderWizard(onCreated = vi.fn()) {
  return render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { mutations: { retry: false }, queries: { retry: false } } })}>
      <BotCreationWizard onCreated={onCreated} />
    </QueryClientProvider>,
  )
}

function renderDialogWizard(onCreated = vi.fn(), onOpenChange = vi.fn()) {
  return {
    onOpenChange,
    ...render(
      <QueryClientProvider client={new QueryClient({ defaultOptions: { mutations: { retry: false }, queries: { retry: false } } })}>
        <BotCreationWizard open onCreated={onCreated} onOpenChange={onOpenChange} />
      </QueryClientProvider>,
    ),
  }
}

async function submitDefaultWizard() {
  const user = userEvent.setup()
  await user.click(screen.getByRole("button", { name: "Continue" }))
  await user.click(screen.getByRole("button", { name: "Continue" }))
  await user.click(screen.getByRole("button", { name: /^Create bot$/i }))
}

describe("BotCreationWizard", () => {
  beforeEach(() => {
    restoreApiMock()
    vi.clearAllMocks()
  })

  afterEach(() => {
    cleanup()
    restoreApiMock()
  })

  it("submits backend simulation payloads and renders persisted success", async () => {
    const seenPayloads: unknown[] = []
    const onCreated = vi.fn()
    installApiMock((config) => {
      if (config.method === "post" && config.url === API_ENDPOINTS.botSimulations) {
        seenPayloads.push(JSON.parse(String(config.data)))
        return simulationDto
      }
      return []
    })

    renderWizard(onCreated)
    await submitDefaultWizard()

    await waitFor(() => expect(screen.getByText("Bot created")).toBeDefined())
    expect(seenPayloads[0]).toMatchObject({
      config: { entry_price: "50000.00", trailing_distance: "2000.00" },
      simulation_type: "trailing_stop",
      symbol: "BTCUSDT",
    })
    expect(onCreated).toHaveBeenCalledWith(expect.objectContaining({ id: "sim-1" }))
    expect(notifyBotPendingEvaluationMock).toHaveBeenCalledTimes(1)
    expect(notifyBotCreatedMock).toHaveBeenCalledTimes(1)
  })

  it("renders in a modal dialog with focusable wizard controls and escape close", async () => {
    const user = userEvent.setup()
    const { onOpenChange } = renderDialogWizard()

    expect(screen.getByRole("dialog", { name: /create bot/i })).toBeDefined()
    expect(screen.getByText(/Step 1 of 4/i)).toBeDefined()

    await user.tab()
    expect(document.activeElement).toBeInstanceOf(HTMLElement)
    expect(["BUTTON", "INPUT", "SELECT"].includes(document.activeElement?.tagName ?? "")).toBe(true)

    await user.keyboard("{Escape}")

    await waitFor(() => expect(onOpenChange).toHaveBeenCalled())
    expect(onOpenChange.mock.calls.some(([open]) => open === false)).toBe(true)
  })

  it("preserves inputs and retries failed backend simulation submits", async () => {
    let attempts = 0
    installApiMock((config) => {
      if (config.method === "post" && config.url === API_ENDPOINTS.botSimulations) {
        attempts += 1
        if (attempts === 1) {
          throw new NormalizedApiError({
            code: "network_error",
            message: "Bot backend unreachable.",
            retryable: true,
          })
        }
        return simulationDto
      }
      return []
    })

    renderWizard()
    await submitDefaultWizard()

    await waitFor(() => expect(screen.getByText("Bot simulation unavailable")).toBeDefined())
    await userEvent.click(screen.getByRole("button", { name: /retry submit/i }))

    await waitFor(() => expect(screen.getByText("Bot created")).toBeDefined())
    expect(attempts).toBe(2)
    expect(notifyBotRetryMock).toHaveBeenCalledWith("BTCUSDT")
  })
})
