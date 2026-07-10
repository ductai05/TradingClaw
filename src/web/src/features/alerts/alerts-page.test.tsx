import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { cleanup, render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it } from "vitest"

import { installApiMock, restoreApiMock } from "@/test/api-test-utils"
import Alerts from "."

function alertDto(index: number, overrides: Record<string, unknown> = {}) {
  const severities = ["critical", "warning", "info"]
  const symbols = ["BTCUSDT", "ETHUSDT", "SOLUSDT"]
  const severity = severities[index % severities.length]
  const symbol = symbols[index % symbols.length]

  return {
    alert_id: `alert-${index}`,
    alert_type: index % 2 === 0 ? "price_break" : "risk_warning",
    created_at: `2026-06-${String((index % 5) + 1).padStart(2, "0")}T12:00:00.000Z`,
    metadata: { severity, ui_type: index % 2 === 0 ? "price" : "risk" },
    mode: "sandbox",
    simulation_id: `sim-${index}`,
    tick: {
      price: String(50000 + index),
      symbol,
      timestamp: `2026-06-${String((index % 5) + 1).padStart(2, "0")}T12:00:00.000Z`,
    },
    trigger_price: String(51000 + index),
    ...overrides,
  }
}

function renderAlerts(alerts = Array.from({ length: 12 }, (_, index) => alertDto(index + 1))) {
  installApiMock((config) => {
    if (config.method === "get" && config.url === "/monitor/alerts") {
      return { alerts, limit: Number(config.params?.limit ?? 50), total: alerts.length }
    }
    return {}
  })

  return render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <Alerts />
    </QueryClientProvider>,
  )
}

describe("Alerts page", () => {
  beforeEach(() => {
    restoreApiMock()
  })

  afterEach(() => {
    cleanup()
    restoreApiMock()
  })

  it("shows alert stats and filters by severity, symbol, type, and date", async () => {
    const user = userEvent.setup()
    renderAlerts([
      alertDto(1),
      alertDto(2, {
        alert_type: "price_break",
        metadata: { severity: "critical", ui_type: "price" },
        tick: { price: "50002", symbol: "BTCUSDT", timestamp: "2026-06-03T12:00:00.000Z" },
      }),
      ...Array.from({ length: 10 }, (_, index) => alertDto(index + 3)),
    ])

    expect(await screen.findByText("Total alerts")).toBeDefined()
    expect(screen.getByLabelText("Total alerts: 12")).toBeDefined()

    await user.selectOptions(screen.getByLabelText("Severity"), "critical")
    await user.selectOptions(screen.getByLabelText("Symbol"), "BTCUSDT")
    await user.selectOptions(screen.getByLabelText("Type"), "price_break")
    await user.selectOptions(screen.getByLabelText("Date"), "2026-06-03")

    expect(screen.getByText("BTCUSDT price break at 51002")).toBeDefined()
    expect(screen.queryByText("ETHUSDT risk warning at 51001")).toBeNull()
  })

  it("acknowledges and dismisses visible alerts with bulk actions", async () => {
    const user = userEvent.setup()
    renderAlerts([alertDto(1), alertDto(2), alertDto(3)])

    expect(await screen.findByLabelText("Unread: 3")).toBeDefined()

    await user.click(screen.getByRole("button", { name: "Acknowledge all" }))

    await waitFor(() => expect(screen.getByLabelText("Unread: 0")).toBeDefined())

    await user.click(screen.getByRole("button", { name: "Dismiss all" }))

    expect(screen.getByText("No alerts match your filters")).toBeDefined()
  })

  it("paginates alerts and keeps counts stable", async () => {
    const user = userEvent.setup()
    renderAlerts()

    expect(await screen.findByText("Page 1 of 3")).toBeDefined()
    expect(screen.getByText("ETHUSDT risk warning at 51001")).toBeDefined()

    await user.click(screen.getByRole("button", { name: "Next page" }))

    expect(screen.getByText("Page 2 of 3")).toBeDefined()
    expect(screen.queryByText("ETHUSDT risk warning at 51001")).toBeNull()
    expect(screen.getByText("BTCUSDT price break at 51006")).toBeDefined()
  })
})
