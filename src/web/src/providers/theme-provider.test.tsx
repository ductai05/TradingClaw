/// <reference types="node" />

import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { readFileSync } from "node:fs"
import { resolve } from "node:path"
import { afterEach, beforeEach, describe, expect, it } from "vitest"

import { useTheme } from "@/hooks/use-theme"
import { THEME_STORAGE_KEY, ThemeProvider } from "./theme-provider"

const themeCss = readFileSync(resolve(process.cwd(), "src/index.css"), "utf-8")

function ThemeProbe() {
  const { setTheme, theme } = useTheme()
  return (
    <button type="button" onClick={() => setTheme("dark")}>
      {theme}
    </button>
  )
}

describe("ThemeProvider", () => {
  beforeEach(() => {
    window.localStorage.clear()
    document.documentElement.className = ""
  })

  afterEach(() => {
    cleanup()
  })

  it("persists theme selection and updates document classes", async () => {
    const user = userEvent.setup()
    render(
      <ThemeProvider>
        <ThemeProbe />
      </ThemeProvider>,
    )

    await user.click(screen.getByRole("button", { name: "system" }))

    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe("dark")
    expect(document.documentElement.classList.contains("dark")).toBe(true)
  })

  it("exposes premium HSL tokens for light and dark visual surfaces", () => {
    expect(themeCss).toContain("--premium-bg-hsl")
    expect(themeCss).toContain("--premium-surface-hsl")
    expect(themeCss).toContain("--premium-emerald-hsl")
    expect(themeCss).toContain("--premium-cyan-hsl")
    expect(themeCss).toContain("--premium-amber-hsl")
    expect(themeCss).toContain("--premium-rose-hsl")
    expect(themeCss).toContain("--glass")
    expect(themeCss).toContain("--glass-border")
    expect(themeCss).toContain(".dark")
    expect(themeCss).toContain("hsl(var(--premium-emerald-hsl))")
  })

  it("disables premium motion utilities when reduced motion is requested", () => {
    expect(themeCss).toContain("@media (prefers-reduced-motion: reduce)")
    expect(themeCss).toContain(".auth-screen")
    expect(themeCss).toContain(".active-pulse")
    expect(themeCss).toContain(".skeleton-shimmer")
    expect(themeCss).toContain("animation: none")
    expect(themeCss).toContain(".interactive-lift")
    expect(themeCss).toContain("transition: none")
  })
})
