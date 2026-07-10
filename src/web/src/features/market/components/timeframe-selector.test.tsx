import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"

import { TimeframeSelector } from "./timeframe-selector"

describe("TimeframeSelector", () => {
  // Auto-cleanup is off (no globals / no afterEach(cleanup) in setup), so unmount between
  // renders — otherwise radios from prior tests linger and getByRole matches duplicates.
  afterEach(() => {
    cleanup()
  })

  it("renders all timeframe buttons with Vietnamese labels", () => {
    render(<TimeframeSelector value="1h" onChange={vi.fn()} />)
    expect(screen.getByRole("radio", { name: "1s" })).toBeDefined()
    expect(screen.getByRole("radio", { name: "15ph" })).toBeDefined()
    expect(screen.getByRole("radio", { name: "1h" })).toBeDefined()
    expect(screen.getByRole("radio", { name: "4h" })).toBeDefined()
    expect(screen.getByRole("radio", { name: "1ng" })).toBeDefined()
    expect(screen.getByRole("radio", { name: "1 tuần" })).toBeDefined()
  })

  it("marks the active timeframe as checked", () => {
    render(<TimeframeSelector value="4h" onChange={vi.fn()} />)
    expect(screen.getByRole("radio", { name: "4h" }).getAttribute("aria-checked")).toBe("true")
    expect(screen.getByRole("radio", { name: "1h" }).getAttribute("aria-checked")).toBe("false")
  })

  it("emits selected timeframe on button click", async () => {
    const onChange = vi.fn()
    const user = userEvent.setup()
    render(<TimeframeSelector value="1h" onChange={onChange} />)

    await user.click(screen.getByRole("radio", { name: "4h" }))
    expect(onChange).toHaveBeenCalledWith("4h")
  })

  it("emits 1w when clicking 1 tuần", async () => {
    const onChange = vi.fn()
    const user = userEvent.setup()
    render(<TimeframeSelector value="1h" onChange={onChange} />)

    await user.click(screen.getByRole("radio", { name: "1 tuần" }))
    expect(onChange).toHaveBeenCalledWith("1w")
  })
})
