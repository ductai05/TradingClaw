import { render, screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"

import { Skeleton } from "@/components/ui/skeleton"
import { GlassSurface } from "./glass-surface"
import { CardSkeleton, FormSkeleton, TableSkeleton } from "./skeletons"

describe("premium skeleton and glass visual states", () => {
  it("uses the reduced-motion-aware shimmer utility on primitive skeletons", () => {
    render(<Skeleton aria-label="Loading price card" className="h-8 w-full" />)

    expect(screen.getByLabelText("Loading price card").className).toContain("skeleton-shimmer")
    expect(screen.getByLabelText("Loading price card").className).not.toContain("animate-pulse")
  })

  it("applies shimmer consistently to composed card, table, and form skeletons", () => {
    const { container } = render(
      <>
        <CardSkeleton />
        <TableSkeleton rows={2} />
        <FormSkeleton />
      </>,
    )

    const skeletons = Array.from(container.querySelectorAll('[data-slot="skeleton"]'))
    expect(skeletons.length).toBeGreaterThanOrEqual(9)
    expect(skeletons.every((node) => node.className.includes("skeleton-shimmer"))).toBe(true)
  })

  it("keeps glass surfaces semantic with premium variants", () => {
    render(
      <>
        <GlassSurface variant="strong" aria-label="Dashboard glass">
          Dashboard
        </GlassSurface>
        <GlassSurface variant="danger" aria-label="Destructive modal glass">
          Delete
        </GlassSurface>
      </>,
    )

    expect(screen.getByLabelText("Dashboard glass").className).toContain("glass-surface-strong")
    expect(screen.getByLabelText("Destructive modal glass").className).toContain("glass-surface-danger")
  })
})
