import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it } from "vitest"

import { CredentialManagement } from "./credential-management"

describe("CredentialManagement", () => {
  it("masks credential values and requires delete confirmation", async () => {
    const user = userEvent.setup()
    render(
      <CredentialManagement
        credentials={[
          {
            id: "key-1",
            label: "Binance API key",
            maskedValue: "bin_****_7K2A",
            updatedAt: "2026-06-02T00:00:00.000Z",
          },
        ]}
      />,
    )

    expect(screen.getByText("bin_****_7K2A")).toBeDefined()
    await user.click(screen.getByRole("button", { name: /delete/i }))

    expect(screen.getByRole("button", { name: /confirm delete/i })).toBeDefined()
  })
})
