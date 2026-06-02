import { render, screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"

import { ActiveBotsGrid } from "./active-bots-grid"

describe("ActiveBotsGrid", () => {
  it("renders running, triggered, stopped, and unavailable counts", () => {
    render(
      <ActiveBotsGrid
        statuses={[
          { status: "running", label: "Running", count: 2 },
          { status: "triggered", label: "Triggered", count: 1 },
          { status: "stopped", label: "Stopped", count: 3 },
          { status: "unavailable", label: "Unavailable", count: 1 },
        ]}
      />,
    )

    expect(screen.getByText("Running")).toBeDefined()
    expect(screen.getByText("Triggered")).toBeDefined()
    expect(screen.getByText("Stopped")).toBeDefined()
    expect(screen.getByText("Unavailable")).toBeDefined()
    expect(screen.getByText("3")).toBeDefined()
  })
})
