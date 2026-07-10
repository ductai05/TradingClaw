import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { ToastProvider } from "./toast-provider"

const dismissMock = vi.hoisted(() => vi.fn())
const sonnerToasterMock = vi.hoisted(() =>
  vi.fn(
    ({
      closeButton,
      toastOptions,
    }: {
      closeButton?: boolean
      toastOptions?: { classNames?: { closeButton?: string } }
    }) => (
      <div
        data-close-button={String(Boolean(closeButton))}
        data-close-position={toastOptions?.classNames?.closeButton ?? ""}
        data-testid="sonner-toaster"
      />
    ),
  ),
)
const useSonnerMock = vi.hoisted(() => vi.fn())

vi.mock("next-themes", () => ({
  useTheme: () => ({ theme: "dark" }),
}))

vi.mock("sonner", () => ({
  Toaster: sonnerToasterMock,
  toast: {
    dismiss: dismissMock,
  },
  useSonner: useSonnerMock,
}))

describe("ToastProvider Phase B1 UX", () => {
  beforeEach(() => {
    dismissMock.mockReset()
    sonnerToasterMock.mockClear()
    useSonnerMock.mockReset()
  })

  afterEach(() => {
    cleanup()
  })

  it("enables individual close controls on toasts", () => {
    useSonnerMock.mockReturnValue({ toasts: [] })

    render(<ToastProvider />)

    expect(screen.getByTestId("sonner-toaster").getAttribute("data-close-button")).toBe("true")
    expect(screen.getByTestId("sonner-toaster").getAttribute("data-close-position")).toContain(
      "right-2",
    )
  })

  it("shows Close all only when multiple notifications exist", async () => {
    const user = userEvent.setup()
    useSonnerMock.mockReturnValue({
      toasts: [{ id: "first" }, { id: "second" }],
    })

    render(<ToastProvider />)

    await user.click(screen.getByRole("button", { name: /close all notifications/i }))

    expect(dismissMock).toHaveBeenCalledTimes(1)
  })

  it("hides Close all for a single notification", () => {
    useSonnerMock.mockReturnValue({ toasts: [{ id: "first" }] })

    render(<ToastProvider />)

    expect(screen.queryByRole("button", { name: /close all notifications/i })).toBeNull()
  })
})
