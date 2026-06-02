import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"

import { TimeframeSelector } from "./timeframe-selector"

describe("TimeframeSelector", () => {
  it("emits selected timeframe changes", async () => {
    const onChange = vi.fn()
    const user = userEvent.setup()
    render(<TimeframeSelector value="1h" onChange={onChange} />)

    await user.click(screen.getByRole("button", { name: "4h" }))

    expect(onChange).toHaveBeenCalledWith("4h")
  })
})
