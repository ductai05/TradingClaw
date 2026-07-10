import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import type { BotDraft } from "../types"

interface BotParametersStepProps {
  draft: BotDraft
  errors?: Record<string, string>
  onBack: () => void
  onChange: (draft: BotDraft) => void
  onNext: () => void
}

function PriceInput({
  error,
  label,
  onChange,
  value,
}: {
  error?: string
  label: string
  value: string
  onChange: (value: string) => void
}) {
  return (
    <label className="grid gap-2 text-sm">
      <span className="text-muted-foreground">{label}</span>
      <Input
        aria-label={label}
        inputMode="decimal"
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
      {error ? <span className="text-xs text-destructive">{error}</span> : null}
    </label>
  )
}

export function BotParametersStep({
  draft,
  errors = {},
  onBack,
  onChange,
  onNext,
}: BotParametersStepProps) {
  return (
    <div className="grid gap-4">
      <div className="glass-surface-subtle grid gap-3 rounded-lg border border-glass-border bg-muted/30 p-3 sm:grid-cols-3">
        <label className="grid gap-2 text-sm">
          <span className="text-muted-foreground">Symbol</span>
          <Input
            aria-label="Symbol"
            value={draft.symbol}
            disabled
          />
        </label>
        <label className="grid gap-2 text-sm">
          <span className="text-muted-foreground">Timeframe</span>
          <select
            aria-label="Timeframe"
            className="h-9 rounded-lg border border-glass-border bg-background/70 px-2 text-sm outline-none focus-visible:focus-premium"
            value={draft.timeframe}
            onChange={(event) =>
              onChange({ ...draft, timeframe: event.target.value as BotDraft["timeframe"] })
            }
          >
            <option value="1m">1m</option>
            <option value="5m">5m</option>
            <option value="15m">15m</option>
            <option value="1h">1h</option>
            <option value="4h">4h</option>
            <option value="1d">1d</option>
          </select>
        </label>
        <label className="grid gap-2 text-sm">
          <span className="text-muted-foreground">Allocation %</span>
          <Input
            aria-label="Allocation %"
            inputMode="decimal"
            value={draft.allocation}
            onChange={(event) => onChange({ ...draft, allocation: event.target.value })}
          />
          {errors.allocation ? (
            <span className="text-xs text-destructive">{errors.allocation}</span>
          ) : null}
        </label>
      </div>
      <div className="grid gap-3 rounded-lg border border-glass-border bg-background/30 p-3 sm:grid-cols-2">
        <PriceInput
          label="Entry price"
          value={draft.entryPrice}
          error={errors.entryPrice}
          onChange={(entryPrice) => onChange({ ...draft, entryPrice })}
        />
        {draft.strategy === "trailing_stop" ? (
          <PriceInput
            label="Trailing distance"
            value={draft.trailingDistance}
            error={errors.trailingDistance}
            onChange={(trailingDistance) => onChange({ ...draft, trailingDistance })}
          />
        ) : (
          <>
            <PriceInput
              label="Take profit"
              value={draft.takeProfitPrice}
              error={errors.takeProfitPrice}
              onChange={(takeProfitPrice) => onChange({ ...draft, takeProfitPrice })}
            />
            <PriceInput
              label="Stop loss"
              value={draft.stopLossPrice}
              error={errors.stopLossPrice}
              onChange={(stopLossPrice) => onChange({ ...draft, stopLossPrice })}
            />
          </>
        )}
      </div>
      <div className="flex justify-between gap-2">
        <Button type="button" variant="outline" onClick={onBack}>
          Back
        </Button>
        <Button type="button" className="interactive-lift" onClick={onNext}>
          Continue
        </Button>
      </div>
    </div>
  )
}
