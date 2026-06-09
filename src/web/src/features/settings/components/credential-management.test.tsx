import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"

import { NormalizedApiError } from "@/lib/api-errors"
import type { CredentialRecord } from "../credentials-api"
import { CredentialManagement } from "./credential-management"

const credentials: CredentialRecord[] = [
  {
    id: "key-1",
    exchangeName: "binance_testnet",
    providerLabel: "Binance Testnet",
    label: "Binance testnet key",
    maskedValue: "bnt_****_7K2A",
    status: "connected",
    enabled: true,
    capabilities: {},
    permissions: ["read", "trade"],
    createdAt: "2026-06-01T00:00:00.000Z",
    updatedAt: "2026-06-02T00:00:00.000Z",
  },
  {
    id: "key-2",
    exchangeName: "binance",
    providerLabel: "Binance",
    label: "Binance fallback key",
    maskedValue: "**** **** ****",
    status: "disconnected",
    enabled: true,
    capabilities: {},
    permissions: ["read"],
    updatedAt: "2026-06-01T00:00:00.000Z",
  },
  {
    id: "key-3",
    exchangeName: "coinbase",
    providerLabel: "Coinbase",
    label: "Unsupported provider key",
    maskedValue: "cb_****_8AA1",
    status: "error",
    enabled: true,
    capabilities: {},
    permissions: [],
    updatedAt: "2026-05-30T00:00:00.000Z",
  },
]

describe("CredentialManagement", () => {
  afterEach(() => {
    cleanup()
  })

  it("renders masked credential rows with provider, status, permissions, and actions", () => {
    render(
      <CredentialManagement
        credentials={credentials}
        onAddCredential={vi.fn()}
        onDelete={vi.fn()}
        onRotate={vi.fn()}
      />,
    )

    expect(screen.getByText("API Credentials")).toBeDefined()
    expect(screen.getByRole("button", { name: /add credential/i })).toBeDefined()
    expect(screen.getByText("Binance Testnet")).toBeDefined()
    expect(screen.getByText("bnt_****_7K2A")).toBeDefined()
    expect(screen.getByText(/created 2026-06-01/i)).toBeDefined()
    expect(screen.getByText(/updated 2026-06-02/i)).toBeDefined()
    expect(screen.getByText("connected")).toBeDefined()
    expect(screen.getByText("disconnected")).toBeDefined()
    expect(screen.getByText("error")).toBeDefined()
    expect(screen.getAllByText("read").length).toBeGreaterThan(0)
    expect(screen.getByText("trade")).toBeDefined()
  })

  it("emits the Add Credential action from populated and empty states", async () => {
    const user = userEvent.setup()
    const onAddCredential = vi.fn()

    const { rerender } = render(
      <CredentialManagement
        credentials={[credentials[0]]}
        onAddCredential={onAddCredential}
        onDelete={vi.fn()}
        onRotate={vi.fn()}
      />,
    )

    await user.click(screen.getByRole("button", { name: /add credential/i }))
    expect(onAddCredential).toHaveBeenCalledTimes(1)

    rerender(
      <CredentialManagement
        credentials={[]}
        onAddCredential={onAddCredential}
        onDelete={vi.fn()}
        onRotate={vi.fn()}
      />,
    )

    expect(screen.getByText("No exchange credentials connected")).toBeDefined()
    await user.click(screen.getByRole("button", { name: /add credential/i }))
    expect(onAddCredential).toHaveBeenCalledTimes(2)
  })

  it("opens confirmation dialogs for rotate and delete actions", async () => {
    const user = userEvent.setup()
    render(
      <CredentialManagement
        credentials={[credentials[0]]}
        onDelete={vi.fn()}
        onRotate={vi.fn()}
      />
    )

    await user.click(screen.getByRole("button", { name: /edit binance testnet key/i }))
    expect(screen.getByRole("alertdialog", { name: /rotate credential/i })).toBeDefined()
    await user.click(screen.getByRole("button", { name: /cancel/i }))

    await user.click(screen.getByRole("button", { name: /delete binance testnet key/i }))
    expect(screen.getByRole("alertdialog", { name: /delete credential/i })).toBeDefined()
  })

  it("renders loading skeleton, empty, unauthorized, and retryable network states", async () => {
    const user = userEvent.setup()
    const onRetry = vi.fn()

    const { container, rerender } = render(
      <CredentialManagement credentials={[]} isLoading onDelete={vi.fn()} onRotate={vi.fn()} />,
    )
    expect(container.querySelector('[data-slot="skeleton"]')).not.toBeNull()

    rerender(
      <CredentialManagement
        credentials={[]}
        onAddCredential={vi.fn()}
        onDelete={vi.fn()}
        onRotate={vi.fn()}
      />,
    )
    expect(screen.getByText("No exchange credentials connected")).toBeDefined()
    expect(screen.getByRole("button", { name: /add credential/i })).toBeDefined()

    rerender(
      <CredentialManagement
        credentials={[]}
        error={
          new NormalizedApiError({
            code: "unauthorized",
            message: "Sign in required.",
            retryable: false,
            status: 401,
          })
        }
        onDelete={vi.fn()}
        onRotate={vi.fn()}
      />,
    )
    expect(screen.getByText("Credentials require authentication")).toBeDefined()

    rerender(
      <CredentialManagement
        credentials={[]}
        error={
          new NormalizedApiError({
            code: "network_error",
            message: "Backend unreachable.",
            retryable: true,
          })
        }
        onDelete={vi.fn()}
        onRetry={onRetry}
        onRotate={vi.fn()}
      />,
    )
    await user.click(screen.getByRole("button", { name: /retry/i }))
    expect(onRetry).toHaveBeenCalledTimes(1)
  })

  it("does not render raw credential fields accidentally attached to rows", () => {
    render(
      <CredentialManagement
        credentials={[
          {
            ...credentials[0],
            apiKey: "SHOULD_NOT_RENDER",
            secretKey: "SHOULD_NOT_RENDER",
          } as CredentialRecord,
        ]}
        onDelete={vi.fn()}
        onRotate={vi.fn()}
      />,
    )

    expect(screen.queryByText("SHOULD_NOT_RENDER")).toBeNull()
  })

  it("displays spinning Refresh icon when isValidating is true", () => {
    render(
      <CredentialManagement
        credentials={credentials}
        isValidating={true}
        onRetry={vi.fn()}
        onDelete={vi.fn()}
        onRotate={vi.fn()}
      />,
    )

    const refreshButton = screen.getByRole("button", { name: /refresh/i })
    expect(refreshButton.querySelector(".animate-spin")).not.toBeNull()
  })
})
