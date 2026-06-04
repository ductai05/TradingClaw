import { Grid2X2, List } from "lucide-react"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

export type ViewMode = "grid" | "list"

interface ViewModeToggleProps {
  className?: string
  onChange: (value: ViewMode) => void
  value: ViewMode
}

const options: Array<{ icon: typeof Grid2X2; label: string; value: ViewMode }> = [
  { icon: Grid2X2, label: "Grid view", value: "grid" },
  { icon: List, label: "List view", value: "list" },
]

export function ViewModeToggle({ className, onChange, value }: ViewModeToggleProps) {
  return (
    <div
      aria-label="View mode"
      className={cn("inline-flex h-9 shrink-0 items-center rounded-lg border border-border bg-background/70 p-1", className)}
      role="group"
    >
      {options.map(({ icon: Icon, label, value: optionValue }) => (
        <Button
          aria-label={label}
          aria-pressed={value === optionValue}
          className={cn(
            "h-7 w-8 rounded-md p-0",
            value === optionValue && "bg-primary text-primary-foreground hover:bg-primary/90",
          )}
          key={optionValue}
          onClick={() => onChange(optionValue)}
          type="button"
          variant={value === optionValue ? "default" : "ghost"}
        >
          <Icon className="h-4 w-4" aria-hidden="true" />
        </Button>
      ))}
    </div>
  )
}
