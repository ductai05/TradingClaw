import { Bot, Shield } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"
import type { BotDraft, BotStrategy } from "../types"

interface BotStrategyStepProps {
  disabledStrategies?: BotStrategy[]
  draft: BotDraft
  error?: string | null
  onChange: (draft: BotDraft) => void
  onNext: () => void
}

const strategies: { value: BotStrategy; label: string; icon: typeof Bot }[] = [
  { value: "trailing_stop", label: "Trailing stop", icon: Bot },
  { value: "oco", label: "OCO", icon: Shield },
]

export function BotStrategyStep({
  disabledStrategies = [],
  draft,
  error,
  onChange,
  onNext,
}: BotStrategyStepProps) {
  return (
    <div className="grid gap-4">
      <div className="grid gap-2 sm:grid-cols-2">
        {strategies.map(({ icon: Icon, label, value }) => {
          const selected = draft.strategy === value
          return (
            <Button
              aria-pressed={selected}
              disabled={disabledStrategies.includes(value)}
              key={value}
              type="button"
              variant="outline"
              className={cn(
                "interactive-lift h-auto justify-start gap-3 border-glass-border bg-background/35 p-3 text-left",
                selected && "border-primary/40 bg-primary/10 text-primary",
              )}
              onClick={() => onChange({ ...draft, strategy: value })}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              {label}
            </Button>
          )
        })}
      </div>
      <label className="grid gap-2 text-sm">
        <span className="text-muted-foreground">Risk level</span>
        <select
          className="h-9 rounded-lg border border-glass-border bg-background/70 px-2 text-sm outline-none focus-visible:focus-premium"
          value={draft.riskLevel}
          onChange={(event) =>
            onChange({ ...draft, riskLevel: event.target.value as BotDraft["riskLevel"] })
          }
        >
          <option value="low">Low</option>
          <option value="medium">Medium</option>
          <option value="high">High</option>
        </select>
      </label>
      <label className="grid gap-2 text-sm">
        <span className="text-muted-foreground">Symbol</span>
        <Input
          value={draft.symbol}
          onChange={(event) => onChange({ ...draft, symbol: event.target.value })}
        />
      </label>
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
      <Button type="button" className="interactive-lift" onClick={onNext}>
        Continue
      </Button>
    </div>
  )
}
