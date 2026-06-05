import { render, screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"

import { ConnectedExchangesStatus } from "./connected-exchanges-status"

describe("ConnectedExchangesStatus", () => {
  it("renders connected and error statuses", () => {
    render(
      <ConnectedExchangesStatus
        exchanges={[
          { id: "binance", name: "Binance", status: "connected" },
          { id: "kraken", name: "Kraken", status: "error" },
        ]}
      />,
    )

    expect(screen.getByText("Binance")).toBeDefined()
    expect(screen.getByText("connected")).toBeDefined()
    expect(screen.getByText("error")).toBeDefined()
  })
})
