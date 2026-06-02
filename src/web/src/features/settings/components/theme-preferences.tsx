import { ThemeToggle } from "@/components/shared/theme-toggle"

export function ThemePreferences() {
  return (
    <section className="grid gap-3 rounded-lg border border-border bg-card p-4">
      <h2 className="text-sm font-medium">Appearance</h2>
      <ThemeToggle />
    </section>
  )
}
