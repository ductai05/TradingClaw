import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it } from "vitest"

import { API_ENDPOINTS } from "@/lib/api-contracts"
import { installApiMock, restoreApiMock } from "@/test/api-test-utils"
import { MlGatewayStatusCard } from "./ml-gateway-status-card"

function renderCard() {
  return render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MlGatewayStatusCard />
    </QueryClientProvider>,
  )
}

describe("MlGatewayStatusCard", () => {
  beforeEach(() => {
    restoreApiMock()
  })

  afterEach(() => {
    cleanup()
    restoreApiMock()
  })

  it("renders model availability and the advisory copy", async () => {
    installApiMock((config) => {
      expect(config.url).toBe(API_ENDPOINTS.mlStatus)
      return {
        state: "degraded",
        gateway_status: "degraded",
        kronos: { state: "available", model_name: "kronos" },
        finbert: { state: "unavailable", reason: "ml_service_not_configured" },
        isolation_forest: { state: "timeout", reason: "timeout", message: "Isolation status timed out." },
        checked_at: "2026-06-03T00:00:00.000Z",
        message: "ML gateway is degraded.",
      }
    })

    renderCard()

    expect(screen.getByText("ML Gateway")).toBeDefined()
    expect(await screen.findByText("Kronos forecast")).toBeDefined()
    expect(screen.getByText("FinBERT sentiment")).toBeDefined()
    expect(screen.getByText("Isolation Forest anomaly")).toBeDefined()
    expect(screen.getByText(/informational only and not trading advice/i)).toBeDefined()
    expect(screen.getAllByText("Timeout").length).toBeGreaterThan(0)
  })
})
