import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it } from "vitest"

import { PasswordStrengthMeter } from "./password-strength-meter"

describe("PasswordStrengthMeter", () => {
  afterEach(() => {
    cleanup()
  })

  it("renders a weak state for failing policy fixtures", () => {
    render(<PasswordStrengthMeter password="weak" />)

    expect(screen.getByText("Weak")).toBeDefined()
    expect(screen.getByRole("progressbar").getAttribute("aria-valuenow")).toBe("20")
  })

  it("renders a strong state for passing policy fixtures", () => {
    render(<PasswordStrengthMeter password="Trading1!" />)

    expect(screen.getByText("Strong")).toBeDefined()
    expect(screen.getByRole("progressbar").getAttribute("aria-valuenow")).toBe("100")
  })
})
