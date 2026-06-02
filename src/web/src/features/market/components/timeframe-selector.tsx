import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import type { Timeframe } from "../types"

interface TimeframeSelectorProps {
  value: Timeframe
  onChange: (value: Timeframe) => void
}

const timeframes: Timeframe[] = ["1m", "5m", "15m", "1h", "4h", "1d"]

export function TimeframeSelector({ onChange, value }: TimeframeSelectorProps) {
  return (
    <div className="flex flex-wrap gap-1 rounded-lg border border-border bg-card p-1">
      {timeframes.map((timeframe) => (
        <Button
          key={timeframe}
          type="button"
          size="sm"
          variant={timeframe === value ? "default" : "ghost"}
          className={cn("h-7 min-w-10", timeframe === value && "bg-primary text-primary-foreground")}
          onClick={() => onChange(timeframe)}
        >
          {timeframe}
        </Button>
      ))}
    </div>
  )
}
