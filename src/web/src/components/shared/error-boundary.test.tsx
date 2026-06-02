import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"
import { MemoryRouter } from "react-router-dom"

import { ErrorBoundary } from "./error-boundary"
import { notifyUnexpectedError } from "./toast-events"

vi.mock("./toast-events", () => ({
  notifyUnexpectedError: vi.fn(),
}))

let shouldThrow = true

function ThrowingChild() {
  if (shouldThrow) throw new Error("render failed")
  return <div>recovered</div>
}

describe("ErrorBoundary", () => {
  it("shows fallback, triggers toast, and retries", async () => {
    shouldThrow = true
    const user = userEvent.setup()
    render(
      <MemoryRouter>
        <ErrorBoundary>
          <ThrowingChild />
        </ErrorBoundary>
      </MemoryRouter>,
    )

    expect(screen.getByText("Application error")).toBeDefined()
    expect(notifyUnexpectedError).toHaveBeenCalledWith("render failed")

    shouldThrow = false
    await user.click(screen.getByRole("button", { name: /retry/i }))

    expect(screen.getByText("recovered")).toBeDefined()
  })
})
