import { useState } from "react"
import { Gauge } from "lucide-react"

import { GlassSurface } from "@/components/shared/glass-surface"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { defaultLLMUsageLimit, type LLMLimitType, type LLMUsageLimit } from "../llm-api"

const limitLabels: Record<LLMLimitType, string> = {
  day: "Per day",
  hour: "Per hour",
  month: "Per month",
  unlimited: "Unlimited",
  year: "Per year",
}

function currency(value: number) {
  return `$${value.toFixed(2)}`
}

export function LLMUsageLimits() {
  const [limit, setLimit] = useState<LLMUsageLimit>(defaultLLMUsageLimit)
  const unlimited = limit.limitType === "unlimited"
  const softUsd = limit.budgetUsd * (limit.softLimitPercent / 100)
  const hardUsd = limit.budgetUsd * (limit.hardLimitPercent / 100)

  function update(next: Partial<LLMUsageLimit>) {
    setLimit((current) => {
      const merged = { ...current, ...next }
      if (merged.hardLimitPercent < merged.softLimitPercent) {
        merged.hardLimitPercent = merged.softLimitPercent
      }
      return merged
    })
  }

  return (
    <GlassSurface className="grid gap-4 p-4" variant="strong">
      <div>
        <h2 className="flex items-center gap-2 text-sm font-semibold">
          <Gauge className="h-4 w-4 text-primary" aria-hidden="true" />
          Usage Limits
        </h2>
        <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
          Local cost guardrails for future LLM enforcement. No backend enforcement is active in this task.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="grid gap-2">
          <Label htmlFor="llm-limit-type">Limit type</Label>
          <select
            id="llm-limit-type"
            className="h-8 rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30"
            value={limit.limitType}
            onChange={(event) => update({ limitType: event.target.value as LLMLimitType })}
          >
            <option value="hour">Per Hour</option>
            <option value="day">Per Day</option>
            <option value="month">Per Month</option>
            <option value="year">Per Year</option>
            <option value="unlimited">Unlimited</option>
          </select>
        </div>

        <div className="grid gap-2">
          <Label htmlFor="llm-budget-amount">Budget amount in USD</Label>
          <Input
            id="llm-budget-amount"
            disabled={unlimited}
            min={0}
            type="number"
            value={limit.budgetUsd}
            onChange={(event) => update({ budgetUsd: Math.max(0, Number(event.target.value) || 0) })}
          />
        </div>

        <div className="grid gap-2">
          <div className="flex items-center justify-between gap-3">
            <Label htmlFor="llm-soft-limit">Soft limit</Label>
            <span className="text-sm tabular-nums text-muted-foreground">{limit.softLimitPercent}%</span>
          </div>
          <Input
            id="llm-soft-limit"
            disabled={unlimited}
            max={100}
            min={0}
            type="range"
            value={limit.softLimitPercent}
            onChange={(event) => update({ softLimitPercent: Number(event.target.value) })}
          />
        </div>

        <div className="grid gap-2">
          <div className="flex items-center justify-between gap-3">
            <Label htmlFor="llm-hard-limit">Hard limit</Label>
            <span className="text-sm tabular-nums text-muted-foreground">{limit.hardLimitPercent}%</span>
          </div>
          <Input
            id="llm-hard-limit"
            disabled={unlimited}
            max={100}
            min={0}
            type="range"
            value={limit.hardLimitPercent}
            onChange={(event) => update({ hardLimitPercent: Number(event.target.value) })}
          />
        </div>
      </div>

      <div className="rounded-lg border border-white/10 bg-white/[0.03] p-3 text-sm">
        {unlimited ? (
          <p>No budget cap is active. Usage remains visible, but enforcement is not enabled.</p>
        ) : (
          <div className="flex flex-wrap gap-3">
            <span>{limitLabels[limit.limitType]}</span>
            <span>{currency(softUsd)} soft alert</span>
            <span>{currency(hardUsd)} hard stop</span>
          </div>
        )}
      </div>
    </GlassSurface>
  )
}
