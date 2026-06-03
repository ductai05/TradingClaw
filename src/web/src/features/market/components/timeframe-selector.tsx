import { cn } from "@/lib/utils"
import type { Timeframe } from "../types"

interface TimeframeSelectorProps {
  value: Timeframe
  onChange: (value: Timeframe) => void
}

const timeframes: Timeframe[] = ["1m", "5m", "15m", "1h", "4h", "1d"]

export function TimeframeSelector({ onChange, value }: TimeframeSelectorProps) {
  const currentIndex = timeframes.indexOf(value)
  const percent = (currentIndex / (timeframes.length - 1)) * 100

  return (
    <div className="flex flex-col gap-2 rounded-lg border border-border bg-card/60 backdrop-blur p-3 min-w-[200px] sm:min-w-[260px]">
      <div className="flex justify-between items-center">
        <span className="text-xs font-medium text-muted-foreground">Timeframe</span>
        <span className="text-sm font-bold text-primary">{value}</span>
      </div>
      
      <div className="relative h-6 flex items-center group">
        <div className="absolute w-full h-1.5 bg-muted/80 rounded-full overflow-hidden">
          <div 
            className="h-full bg-gradient-to-r from-primary/60 to-primary transition-all duration-300 ease-out" 
            style={{ width: `${percent}%` }}
          />
        </div>
        
        <input
          type="range"
          min={0}
          max={timeframes.length - 1}
          step={1}
          value={currentIndex}
          onChange={(e) => onChange(timeframes[parseInt(e.target.value)])}
          className="absolute w-full h-full opacity-0 cursor-pointer z-10"
          aria-label="Select timeframe"
        />
        
        <div 
          className="absolute h-4 w-4 rounded-full bg-background border-2 border-primary shadow-sm pointer-events-none transition-all duration-300 ease-out group-hover:scale-110 group-active:scale-95"
          style={{ 
            left: `calc(${percent}% - 8px)`,
          }}
        />
      </div>
      
      <div className="flex justify-between px-0.5 mt-0.5">
        {timeframes.map((tf, i) => (
          <span 
            key={tf} 
            className={cn(
              "text-[10px] transition-colors cursor-pointer select-none",
              tf === value ? "text-primary font-bold" : "text-muted-foreground hover:text-foreground"
            )}
            onClick={() => onChange(tf)}
          >
            {tf}
          </span>
        ))}
      </div>
    </div>
  )
}
