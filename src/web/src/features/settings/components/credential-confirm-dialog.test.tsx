import { render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { useState } from "react"
import { describe, expect, it, vi } from "vitest"

import type { CredentialRecord } from "../credentials-api"
import { CredentialConfirmDialog } from "./credential-confirm-dialog"

const credential: CredentialRecord = {
  id: "cred-1",
  exchangeName: "binance_testnet",
  providerLabel: "Binance Testnet",
  label: "Binance testnet key",
  maskedValue: "bnt_****_9K2A",
  status: "connected",
  enabled: true,
  capabilities: {},
  permissions: ["read", "trade"],
  updatedAt: "2026-06-02T00:00:00.000Z",
}

function DialogHarness({
  loading = false,
  mode,
  onConfirm,
}: {
  loading?: boolean
  mode: "delete" | "rotate"
  onConfirm: Parameters<typeof CredentialConfirmDialog>[0]["onConfirm"]
}) {
  const [open, setOpen] = useState(true)
  return (
    <CredentialConfirmDialog
      credential={credential}
      loading={loading}
      mode={mode}
      open={open}
      onConfirm={onConfirm}
      onOpenChange={setOpen}
    />
  )
}

describe("CredentialConfirmDialog", () => {
  it("cancels delete without confirming the destructive action", async () => {
    const user = userEvent.setup()
    const onConfirm = vi.fn()
    render(<DialogHarness mode="delete" onConfirm={onConfirm} />)

    expect(screen.getByRole("alertdialog", { name: /delete credential/i })).toBeDefined()
    await user.click(screen.getByRole("button", { name: /cancel/i }))

    await waitFor(() => {
      expect(screen.queryByRole("alertdialog", { name: /delete credential/i })).toBeNull()
    })
    expect(onConfirm).not.toHaveBeenCalled()
  })

  it("confirms delete with destructive action labeling", async () => {
    const user = userEvent.setup()
    const onConfirm = vi.fn()
    render(<DialogHarness mode="delete" onConfirm={onConfirm} />)

    expect(screen.getByText(/permanently remove/i)).toBeDefined()
    await user.click(screen.getByRole("button", { name: /delete credential/i }))

    expect(onConfirm).toHaveBeenCalledTimes(1)
    expect(onConfirm).toHaveBeenCalledWith()
  })

  it("cancels rotate without submitting replacement credential values", async () => {
    const user = userEvent.setup()
    const onConfirm = vi.fn()
    render(<DialogHarness mode="rotate" onConfirm={onConfirm} />)

    await user.type(screen.getByLabelText(/replacement api key/i), "provided api key")
    await user.type(screen.getByLabelText(/replacement secret key/i), "provided secret key")
    await user.click(screen.getByRole("button", { name: /cancel/i }))

    expect(onConfirm).not.toHaveBeenCalled()
  })

  it("confirms rotate only after replacement values are provided", async () => {
    const user = userEvent.setup()
    const onConfirm = vi.fn()
    render(<DialogHarness mode="rotate" onConfirm={onConfirm} />)

    const confirm = screen.getByRole("button", { name: /rotate credential/i })
    expect((confirm as HTMLButtonElement).disabled).toBe(true)

    await user.type(screen.getByLabelText(/replacement api key/i), "provided api key")
    await user.type(screen.getByLabelText(/replacement secret key/i), "provided secret key")
    await user.clear(screen.getByLabelText(/credential label/i))
    await user.type(screen.getByLabelText(/credential label/i), "Replacement key")
    await user.click(confirm)

    expect(onConfirm).toHaveBeenCalledWith({
      apiKey: "provided api key",
      keyLabel: "Replacement key",
      secretKey: "provided secret key",
    })
  })

  it("disables actions and labels mutation loading state", () => {
    render(<DialogHarness loading mode="rotate" onConfirm={vi.fn()} />)

    expect(
      (screen.getByRole("button", { name: /rotating credential/i }) as HTMLButtonElement)
        .disabled,
    ).toBe(true)
    expect((screen.getByRole("button", { name: /cancel/i }) as HTMLButtonElement).disabled).toBe(
      true,
    )
  })
})
