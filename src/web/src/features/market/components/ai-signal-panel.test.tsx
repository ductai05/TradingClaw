import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it } from "vitest"

import { installApiMock, restoreApiMock } from "@/test/api-test-utils"
import { AiSignalPanel } from "./ai-signal-panel"

function createClient() {
  return new QueryClient({
    defaultOptions: {
      mutations: { retry: false },
      queries: { retry: false },
    },
  })
}

function renderSignalPanel() {
  return render(
    <QueryClientProvider client={createClient()}>
      <AiSignalPanel symbol="BTCUSDT" timeframe="1h" />
    </QueryClientProvider>,
  )
}

describe("AiSignalPanel", () => {
  beforeEach(() => {
    restoreApiMock()
    installApiMock(() => [])
  })

  afterEach(() => {
    cleanup()
    restoreApiMock()
  })

  it("renders the Bots tab by default", () => {
    renderSignalPanel()

    expect(screen.getByRole("button", { name: /^bots$/i })).toBeDefined()
    expect(screen.getByRole("button", { name: /^order$/i })).toBeDefined()
    expect(screen.getByRole("button", { name: /^tutor$/i })).toBeDefined()
    expect(screen.getByRole("heading", { name: "Bots" })).toBeDefined()
  })

  it("switches to the Order tab when clicked", async () => {
    const user = userEvent.setup()
    renderSignalPanel()

    await user.click(screen.getByRole("button", { name: /^order$/i }))

    expect(screen.getByText("Order ticket")).toBeDefined()
    expect(screen.queryByRole("heading", { name: "Bots" })).toBeNull()
  })

  it("switches to the Tutor tab when clicked", async () => {
    const user = userEvent.setup()
    renderSignalPanel()

    await user.click(screen.getByRole("button", { name: /^tutor$/i }))

    expect(screen.getByText("Tutor Coaching")).toBeDefined()
    expect(screen.queryByRole("heading", { name: "Bots" })).toBeNull()
  })
})
