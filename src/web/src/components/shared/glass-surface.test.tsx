import { render, screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"

import { GlassSurface } from "./glass-surface"

describe("GlassSurface", () => {
  it("renders accessible content with the default glass class", () => {
    render(<GlassSurface>Trading panel</GlassSurface>)

    expect(screen.getByText("Trading panel").className).toContain("glass-surface")
  })

  it("supports semantic variants and custom elements", () => {
    render(
      <GlassSurface as="section" variant="danger" aria-label="Credential warning">
        Delete credential
      </GlassSurface>,
    )

    expect(screen.getByLabelText("Credential warning").className).toContain("glass-surface-danger")
  })
})
