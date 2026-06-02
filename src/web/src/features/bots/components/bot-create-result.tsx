import { useEffect } from "react"
import { CheckCircle2, CircleAlert } from "lucide-react"

import { Button } from "@/components/ui/button"
import { notifyError, notifySuccess } from "@/components/shared/toast-events"
import type { Bot } from "@/types/bot"

interface BotCreateResultProps {
  bot: Bot | null
  error: string | null
  onReset: () => void
}

export function BotCreateResult({ bot, error, onReset }: BotCreateResultProps) {
  useEffect(() => {
    if (bot) notifySuccess("Bot created", `${bot.symbol} simulation is ready.`)
    if (error) notifyError("Bot creation failed", error)
  }, [bot, error])

  return (
    <div className="grid gap-4 rounded-lg border border-border bg-card p-4 text-sm">
      {bot ? (
        <div className="flex items-start gap-3">
          <CheckCircle2 className="mt-0.5 h-5 w-5 text-emerald-600" aria-hidden="true" />
          <div>
            <h3 className="font-medium">Bot created</h3>
            <p className="mt-1 text-muted-foreground">
              {bot.name} is tracking {bot.symbol}.
            </p>
          </div>
        </div>
      ) : (
        <div className="flex items-start gap-3">
          <CircleAlert className="mt-0.5 h-5 w-5 text-destructive" aria-hidden="true" />
          <div>
            <h3 className="font-medium">Creation failed</h3>
            <p className="mt-1 text-muted-foreground">{error}</p>
          </div>
        </div>
      )}
      <Button type="button" variant="outline" onClick={onReset}>
        Create another
      </Button>
    </div>
  )
}
