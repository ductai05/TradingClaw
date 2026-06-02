import { Bot, Shield } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"
import type { BotDraft, BotStrategy } from "../types"

interface BotStrategyStepProps {
  draft: BotDraft
  error?: string | null
  onChange: (draft: BotDraft) => void
  onNext: () => void
}

const strategies: { value: BotStrategy; label: string; icon: typeof Bot }[] = [
  { value: "trailing_stop", label: "Trailing stop", icon: Bot },
  { value: "oco", label: "OCO", icon: Shield },
]

export function BotStrategyStep({ draft, error, onChange, onNext }: BotStrategyStepProps) {
  return (
    <div className="grid gap-4">
      <div className="grid gap-2 sm:grid-cols-2">
        {strategies.map(({ icon: Icon, label, value }) => (
          <Button
            key={value}
            type="button"
            variant="outline"
            className={cn(
              "h-auto justify-start gap-3 p-3",
              draft.strategy === value && "border-primary bg-primary/10",
            )}
            onClick={() => onChange({ ...draft, strategy: value })}
          >
            <Icon className="h-4 w-4" aria-hidden="true" />
            {label}
          </Button>
        ))}
      </div>
      <label className="grid gap-2 text-sm">
        <span className="text-muted-foreground">Symbol</span>
        <Input
          value={draft.symbol}
          onChange={(event) => onChange({ ...draft, symbol: event.target.value })}
        />
      </label>
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
      <Button type="button" onClick={onNext}>
        Continue
      </Button>
    </div>
  )
}
