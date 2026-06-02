import { Monitor, Moon, Sun } from "lucide-react"

import { Button } from "@/components/ui/button"
import { useTheme } from "@/hooks/use-theme"
import type { ThemePreference } from "@/providers/theme-provider"

const options: { value: ThemePreference; label: string; icon: typeof Sun }[] = [
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
  { value: "system", label: "System", icon: Monitor },
]

export function ThemeToggle() {
  const { setTheme, theme } = useTheme()

  return (
    <div className="flex rounded-lg border border-border bg-muted p-1">
      {options.map(({ icon: Icon, label, value }) => (
        <Button
          key={value}
          type="button"
          size="icon-sm"
          variant={theme === value ? "default" : "ghost"}
          aria-label={label}
          onClick={() => setTheme(value)}
        >
          <Icon className="h-4 w-4" aria-hidden="true" />
        </Button>
      ))}
    </div>
  )
}
