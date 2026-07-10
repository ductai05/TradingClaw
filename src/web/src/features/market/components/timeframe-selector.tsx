import { cn } from "@/lib/utils"
import type { Timeframe } from "../types"

interface TimeframeSelectorProps {
  value: Timeframe
  onChange: (value: Timeframe) => void
}

const timeframeOptions: { value: Timeframe; label: string }[] = [
  { value: "1m", label: "1s" },
  { value: "5m", label: "5ph" },
  { value: "15m", label: "15ph" },
  { value: "1h", label: "1h" },
  { value: "4h", label: "4h" },
  { value: "1d", label: "1ng" },
  { value: "1w", label: "1 tuần" },
]

/**
 * Inline timeframe button bar with Vietnamese labels.
 * Replaces the previous slider-based TimeframeSelector.
 */
export function TimeframeSelector({ onChange, value }: TimeframeSelectorProps) {
  return (
    <div
      className="flex items-center gap-1 rounded-lg bg-muted/40 px-1.5 py-1"
      role="radiogroup"
      aria-label="Chọn khung thời gian"
    >
      <span className="mr-1 hidden text-xs font-medium text-muted-foreground sm:inline">
        Thời gian
      </span>
      {timeframeOptions.map((tf) => (
        <button
          key={tf.value}
          type="button"
          role="radio"
          aria-checked={tf.value === value}
          aria-label={tf.label}
          className={cn(
            "rounded-md px-2.5 py-1 text-xs font-medium tabular-nums transition-all duration-200",
            "focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1",
            tf.value === value
              ? "bg-background text-foreground shadow-sm ring-1 ring-border/80"
              : "text-muted-foreground hover:bg-background/50 hover:text-foreground",
          )}
          onClick={() => onChange(tf.value)}
        >
          {tf.label}
        </button>
      ))}
    </div>
  )
}
