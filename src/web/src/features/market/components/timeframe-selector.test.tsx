import { fireEvent, render, screen } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"

import { TimeframeSelector } from "./timeframe-selector"

describe("TimeframeSelector", () => {
  it("emits selected timeframe changes", () => {
    const onChange = vi.fn()
    render(<TimeframeSelector value="1h" onChange={onChange} />)

    fireEvent.change(screen.getByRole("slider", { name: "Select timeframe" }), {
      target: { value: "4" },
    })

    expect(onChange).toHaveBeenCalledWith("4h")
  })
})
