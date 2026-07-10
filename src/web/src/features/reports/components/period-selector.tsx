import { useState } from "react"
import { CalendarDays, ChevronDown } from "lucide-react"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { REPORT_PERIODS } from "../api/reports-api"
import type { ReportPeriodValue } from "../types"

interface PeriodSelectorProps {
  value: ReportPeriodValue
  onChange: (value: ReportPeriodValue) => void
}

export function PeriodSelector({ onChange, value }: PeriodSelectorProps) {
  const [open, setOpen] = useState(false)
  const selected = REPORT_PERIODS.find((period) => period.value === value) ?? REPORT_PERIODS[0]

  function selectPeriod(nextValue: ReportPeriodValue) {
    onChange(nextValue)
    setOpen(false)
  }

  return (
    <div className="relative">
      <Button
        type="button"
        variant="outline"
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-label="Report period"
        onClick={() => setOpen((current) => !current)}
      >
        <CalendarDays className="h-4 w-4" />
        {selected.label}
        <ChevronDown className="h-4 w-4 text-muted-foreground" />
      </Button>
      {open && (
        <div
          role="listbox"
          aria-label="Report period options"
          className="absolute right-0 z-20 mt-2 w-44 rounded-lg border border-border bg-popover p-1 text-sm text-popover-foreground shadow-md"
        >
          {REPORT_PERIODS.map((period) => (
            <button
              key={period.value}
              type="button"
              role="option"
              aria-selected={period.value === value}
              className={cn(
                "flex w-full items-center justify-between rounded-md px-2 py-1.5 text-left hover:bg-muted",
                period.value === value && "bg-muted font-medium",
              )}
              onClick={() => selectPeriod(period.value)}
            >
              <span>{period.label}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
