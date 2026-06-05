import { MonitorSmartphone, Palette } from "lucide-react"

import { GlassSurface } from "@/components/shared/glass-surface"
import { ThemeToggle } from "@/components/shared/theme-toggle"
import { useTheme } from "@/hooks/use-theme"

const themeLabels = {
  dark: "Dark",
  light: "Light",
  system: "System",
} as const

export function ThemePreferences() {
  const { theme } = useTheme()

  return (
    <section className="grid gap-4" aria-labelledby="appearance-heading">
      <GlassSurface className="rounded-lg p-4" variant="subtle">
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-primary/25 bg-primary/10 text-primary">
            <Palette className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h2 id="appearance-heading" className="text-sm font-semibold">
              Appearance
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Theme controls update the local preview and persist through the shared theme provider.
            </p>
          </div>
        </div>
      </GlassSurface>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
        <GlassSurface className="rounded-lg p-4" variant="subtle">
          <h3 className="text-sm font-semibold">Theme selector</h3>
          <div className="mt-3 w-fit">
            <ThemeToggle />
          </div>
          <p className="mt-3 text-sm text-muted-foreground">
            Selected theme: {themeLabels[theme]}
          </p>
        </GlassSurface>

        <GlassSurface className="rounded-lg p-4" variant="strong">
          <div className="mb-3 flex items-center gap-2 text-sm font-semibold">
            <MonitorSmartphone className="h-4 w-4 text-primary" aria-hidden="true" />
            Live theme preview
          </div>
          <div className="rounded-lg border border-border/70 bg-background/75 p-3">
            <p className="text-sm font-medium">Preview workspace</p>
            <p className="mt-1 text-xs text-muted-foreground">
              A compact sample of the surfaces used across Bots, Alerts, and Journal.
            </p>
            <div className="mt-4 grid gap-2">
              <div className="rounded-lg border border-primary/25 bg-primary/10 px-3 py-2 text-xs text-primary">
                Active strategy card
              </div>
              <div className="rounded-lg border border-emerald-500/25 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-300">
                Confirmed alert row
              </div>
              <div className="rounded-lg border border-border bg-card px-3 py-2 text-xs text-muted-foreground">
                Journal note surface
              </div>
            </div>
          </div>
        </GlassSurface>
      </div>
    </section>
  )
}
