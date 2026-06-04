import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it } from "vitest"

import { API_ENDPOINTS } from "@/lib/api-contracts"
import { installApiMock, restoreApiMock } from "@/test/api-test-utils"
import { SignalOrderDialog } from "./signal-order-dialog"

describe("SignalOrderDialog", () => {
  beforeEach(() => restoreApiMock())

  it("requests sandbox order preview", async () => {
    installApiMock((config) => {
      expect(config.url).toBe(API_ENDPOINTS.signalOrderPreview("sig-1"))
      return {
        signal_id: "sig-1",
        mode: "sandbox",
        asset_symbol: "BTCUSDT",
        direction: "BUY",
        quantity: 0.01,
        order_type: "MARKET",
        warning: "LIVE_TRADING_ENABLED=false enforced; signal orders remain sandbox-only.",
      }
    })

    render(
      <QueryClientProvider client={new QueryClient({ defaultOptions: { mutations: { retry: false } } })}>
        <SignalOrderDialog
          open
          onOpenChange={() => undefined}
          signal={{ id: "sig-1", asset_symbol: "BTCUSDT", timeframe: "1h", direction: "BUY", confidence_score: 0.8, forecasted_at: "2026-06-04T00:00:00Z" }}
        />
      </QueryClientProvider>,
    )

    await userEvent.click(screen.getByText("Preview sandbox order"))

    expect(await screen.findByText("LIVE_TRADING_ENABLED=false enforced; signal orders remain sandbox-only.")).toBeDefined()
  })
})
