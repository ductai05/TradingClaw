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
      <Input inputMode="decimal" value={value} onChange={(event) => onChange(event.target.value)} />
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
      <div className="grid gap-3 sm:grid-cols-2">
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
        <Button type="button" onClick={onNext}>
          Continue
        </Button>
      </div>
    </div>
  )
}
