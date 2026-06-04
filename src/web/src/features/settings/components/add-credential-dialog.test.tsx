import { cleanup, render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { useState } from "react"
import { afterEach, describe, expect, it, vi } from "vitest"

import { AddCredentialDialog } from "./add-credential-dialog"

type SubmitValues = Parameters<typeof AddCredentialDialog>[0]["onSubmit"] extends (
  values: infer Values,
) => unknown
  ? Values
  : never

function DialogHarness({
  loading = false,
  onSubmit,
}: {
  loading?: boolean
  onSubmit: (values: SubmitValues) => Promise<void> | void
}) {
  const [open, setOpen] = useState(true)
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        Reopen
      </button>
      <AddCredentialDialog
        loading={loading}
        open={open}
        onOpenChange={setOpen}
        onSubmit={onSubmit}
      />
    </>
  )
}

describe("AddCredentialDialog", () => {
  afterEach(() => {
    cleanup()
  })

  it("submits selected exchange, API key, secret key, and optional label", async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn().mockResolvedValue(undefined)
    render(<DialogHarness onSubmit={onSubmit} />)

    await user.selectOptions(screen.getByLabelText(/exchange/i), "binance_testnet")
    await user.type(screen.getByLabelText(/^api key$/i), "testApiInput")
    const secretInput = screen.getByLabelText(/^secret key$/i) as HTMLInputElement
    expect(secretInput.type).toBe("password")
    await user.type(secretInput, "testSecretInput")
    await user.type(screen.getByLabelText(/key label/i), "Sandbox label")
    await user.click(screen.getByRole("button", { name: /^add credential$/i }))

    await waitFor(() =>
      expect(onSubmit).toHaveBeenCalledWith({
        apiKey: "testApiInput",
        exchangeName: "binance_testnet",
        keyLabel: "Sandbox label",
        secretKey: "testSecretInput",
      }),
    )
  })

  it("requires API key and secret key before submit", async () => {
    const user = userEvent.setup()
    render(<DialogHarness onSubmit={vi.fn()} />)

    const submit = screen.getByRole("button", { name: /^add credential$/i })
    expect((submit as HTMLButtonElement).disabled).toBe(true)

    await user.type(screen.getByLabelText(/^api key$/i), "testApiInput")
    expect((submit as HTMLButtonElement).disabled).toBe(true)

    await user.type(screen.getByLabelText(/^secret key$/i), "testSecretInput")
    expect((submit as HTMLButtonElement).disabled).toBe(false)
  })

  it("clears form values after cancel and reopen", async () => {
    const user = userEvent.setup()
    render(<DialogHarness onSubmit={vi.fn()} />)

    await user.selectOptions(screen.getByLabelText(/exchange/i), "binance_testnet")
    await user.type(screen.getByLabelText(/^api key$/i), "testApiInput")
    await user.type(screen.getByLabelText(/^secret key$/i), "testSecretInput")
    await user.type(screen.getByLabelText(/key label/i), "Sandbox label")
    await user.click(screen.getByRole("button", { name: /cancel/i }))
    await user.click(screen.getByRole("button", { name: /reopen/i }))

    expect((screen.getByLabelText(/exchange/i) as HTMLSelectElement).value).toBe("binance")
    expect((screen.getByLabelText(/^api key$/i) as HTMLInputElement).value).toBe("")
    expect((screen.getByLabelText(/^secret key$/i) as HTMLInputElement).value).toBe("")
    expect((screen.getByLabelText(/key label/i) as HTMLInputElement).value).toBe("")
  })

  it("disables actions while submitting", () => {
    render(<DialogHarness loading onSubmit={vi.fn()} />)

    expect(
      (screen.getByRole("button", { name: /saving credential/i }) as HTMLButtonElement)
        .disabled,
    ).toBe(true)
    expect((screen.getByRole("button", { name: /cancel/i }) as HTMLButtonElement).disabled).toBe(
      true,
    )
  })
})
