import { Button } from "@/components/ui/button"
import { priceLevelsForDraft } from "../bot-wizard"
import type { BotDraft } from "../types"
import { BotPriceLevels } from "./bot-price-levels"
import { BotReviewSidebar } from "./bot-review-sidebar"

interface BotReviewStepProps {
  draft: BotDraft
  creating?: boolean
  onBack: () => void
  onCreate: () => void
}

export function BotReviewStep({ creating, draft, onBack, onCreate }: BotReviewStepProps) {
  return (
    <div className="grid gap-4">
      <BotReviewSidebar backendReady draft={draft} />
      <div className="glass-surface-subtle rounded-lg border border-glass-border bg-muted/30 p-4 text-sm">
        <div className="grid gap-2 sm:grid-cols-2">
          <div>
            <span className="text-muted-foreground">Symbol</span>
            <div className="font-medium">{draft.symbol.toUpperCase()}</div>
          </div>
          <div>
            <span className="text-muted-foreground">Strategy</span>
            <div className="font-medium">
              {draft.strategy === "trailing_stop" ? "Trailing stop" : "OCO"}
            </div>
          </div>
        </div>
      </div>
      <BotPriceLevels levels={priceLevelsForDraft(draft)} />
      <div className="flex justify-between gap-2">
        <Button type="button" variant="outline" onClick={onBack}>
          Back
        </Button>
        <Button type="button" className="interactive-lift" disabled={creating} onClick={onCreate}>
          {creating ? "Creating" : "Create bot"}
        </Button>
      </div>
    </div>
  )
}
