import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"

import { ProtectedWorkflowState } from "./protected-workflow-state"

describe("ProtectedWorkflowState", () => {
  it("renders loading skeletons", () => {
    const { container } = render(<ProtectedWorkflowState status="loading" />)

    expect(container.querySelector(".skeleton-shimmer")).toBeTruthy()
  })

  it("renders unauthorized guidance", () => {
    render(<ProtectedWorkflowState status="unauthorized" />)

    expect(screen.getByText("Authentication required")).toBeDefined()
  })

  it("renders retry action for network failures", async () => {
    const user = userEvent.setup()
    const onRetry = vi.fn()
    render(<ProtectedWorkflowState status="network-error" onRetry={onRetry} />)

    await user.click(screen.getByRole("button", { name: /retry/i }))

    expect(onRetry).toHaveBeenCalledTimes(1)
  })
})
