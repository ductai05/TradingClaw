import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import { MemoryRouter } from "react-router-dom"

import { NormalizedApiError } from "@/lib/api-errors"
import { ActiveBotsGrid } from "./active-bots-grid"

describe("ActiveBotsGrid", () => {
  afterEach(() => {
    cleanup()
  })

  it("renders running, triggered, stopped, and unavailable counts", () => {
    render(
      <MemoryRouter>
        <ActiveBotsGrid
          statuses={[
            { status: "running", label: "Running", count: 2 },
            { status: "triggered", label: "Triggered", count: 1 },
            { status: "stopped", label: "Stopped", count: 3 },
            { status: "unavailable", label: "Unavailable", count: 1 },
          ]}
        />
      </MemoryRouter>,
    )

    expect(screen.getByText("Running")).toBeDefined()
    expect(screen.getByText("Triggered")).toBeDefined()
    expect(screen.getByText("Stopped")).toBeDefined()
    expect(screen.getByText("Unavailable")).toBeDefined()
    expect(screen.getByText("3")).toBeDefined()
  })

  it("renders skeletons, empty state, and retryable network state", async () => {
    const user = userEvent.setup()
    const onRetry = vi.fn()
    const { container, rerender } = render(
      <MemoryRouter>
        <ActiveBotsGrid loading />
      </MemoryRouter>,
    )

    expect(container.querySelector('[data-slot="skeleton"]')).not.toBeNull()

    rerender(
      <MemoryRouter>
        <ActiveBotsGrid statuses={[]} />
      </MemoryRouter>,
    )
    expect(screen.getByText("No bot status reported")).toBeDefined()

    rerender(
      <MemoryRouter>
        <ActiveBotsGrid
          error={
            new NormalizedApiError({
              code: "network_error",
              message: "Backend unreachable.",
              retryable: true,
            })
          }
          onRetry={onRetry}
        />
      </MemoryRouter>,
    )
    await user.click(screen.getByRole("button", { name: /retry/i }))
    expect(onRetry).toHaveBeenCalledTimes(1)
  })
})
