import { Button } from "@/components/ui/button"
import type { BotDraft } from "../types"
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
