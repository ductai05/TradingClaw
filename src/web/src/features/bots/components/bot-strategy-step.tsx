import { Bot, Shield, Layers, Zap } from "lucide-react"

import { Button } from "@/components/ui/button"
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

const ALL_SYSTEM_SYMBOLS = ["BNBUSDT", "BTCUSDT", "ETHUSDT", "LTCUSDT", "TRXUSDT", "XRPUSDT", "ADAUSDT"]

const riskOptions = [
  {
    value: "low" as const,
    label: "Low Risk",
    description: "Low volatility, focused on capital preservation and steady returns.",
    icon: Shield,
    highlightClass: "border-emerald-500 bg-emerald-500/10 text-emerald-400 shadow-sm shadow-emerald-500/20",
  },
  {
    value: "medium" as const,
    label: "Medium Risk",
    description: "Balanced growth and risk, suitable for moderate market fluctuations.",
    icon: Layers,
    highlightClass: "border-amber-500 bg-amber-500/10 text-amber-400 shadow-sm shadow-amber-500/20",
  },
  {
    value: "high" as const,
    label: "High Risk",
    description: "High volatility, maximizing aggressive returns through active trading.",
    icon: Zap,
    highlightClass: "border-rose-500 bg-rose-500/10 text-rose-400 shadow-sm shadow-rose-500/20",
  },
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
                "interactive-lift h-auto justify-start gap-3 border-glass-border bg-background/35 p-3.5 text-left transition-all duration-200 select-none",
                selected
                  ? "border-emerald-500 bg-emerald-500/10 text-emerald-400 shadow-sm shadow-emerald-500/20 font-semibold"
                  : "hover:bg-muted/30",
              )}
              onClick={() => onChange({ ...draft, strategy: value })}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              {label}
            </Button>
          )
        })}
      </div>

      <div className="grid gap-2 text-sm">
        <span className="text-muted-foreground font-medium">Risk level</span>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {riskOptions.map((opt) => {
            const Icon = opt.icon
            const isSelected = draft.riskLevel === opt.value
            return (
              <div
                key={opt.value}
                onClick={() => onChange({ ...draft, riskLevel: opt.value })}
                className={cn(
                  "flex flex-col gap-2 rounded-xl border p-4 cursor-pointer transition-all duration-200 select-none hover:bg-muted/30",
                  isSelected
                    ? opt.highlightClass
                    : "border-glass-border bg-background/30 text-muted-foreground hover:border-muted-foreground/20 hover:text-foreground"
                )}
              >
                <div className="flex items-center gap-2">
                  <Icon className={cn("size-4 shrink-0", isSelected ? "" : "text-muted-foreground")} />
                  <span className="font-semibold text-sm">{opt.label}</span>
                </div>
                <p className="text-xs leading-normal opacity-90">{opt.description}</p>
              </div>
            )
          })}
        </div>
      </div>

      <label className="grid gap-2 text-sm">
        <span className="text-muted-foreground font-medium">Symbol</span>
        <select
          aria-label="Symbol"
          className="h-9 rounded-lg border border-glass-border bg-background/70 px-2 text-sm outline-none focus-visible:focus-premium"
          value={draft.symbol}
          onChange={(event) => onChange({ ...draft, symbol: event.target.value })}
        >
          {ALL_SYSTEM_SYMBOLS.map((sym) => (
            <option key={sym} value={sym}>
              {sym}
            </option>
          ))}
        </select>
      </label>

      {error ? <p className="text-sm text-destructive">{error}</p> : null}
      <Button type="button" className="interactive-lift" onClick={onNext}>
        Continue
      </Button>
    </div>
  )
}
