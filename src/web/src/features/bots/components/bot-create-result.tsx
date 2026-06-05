import { useEffect } from "react"
import { CheckCircle2, CircleAlert, Loader2 } from "lucide-react"

import { Button } from "@/components/ui/button"
import { notifyBotCreated, notifyBotCreateFailed } from "@/components/shared/toast-events"
import type { Bot } from "@/types/bot"

interface BotCreateResultProps {
  bot: Bot | null
  error: string | null
  onRetry?: () => void
  onReset: () => void
  retrying?: boolean
}

export function BotCreateResult({
  bot,
  error,
  onReset,
  onRetry,
  retrying,
}: BotCreateResultProps) {
  useEffect(() => {
    if (bot) notifyBotCreated(bot.symbol)
    if (error) notifyBotCreateFailed(new Error(error))
  }, [bot, error])

  return (
    <div className="grid gap-4 rounded-lg border border-border bg-card p-4 text-sm">
      {!bot && !error ? (
        <div className="flex items-start gap-3">
          <Loader2 className="mt-0.5 h-5 w-5 animate-spin text-primary" aria-hidden="true" />
          <div>
            <h3 className="font-medium">Bot simulation pending</h3>
            <p className="mt-1 text-muted-foreground">
              The backend simulation is evaluating.
            </p>
          </div>
        </div>
      ) : bot ? (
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
            <h3 className="font-medium">Bot simulation unavailable</h3>
            <p className="mt-1 text-muted-foreground">{error}</p>
          </div>
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        {error && onRetry ? (
          <Button type="button" onClick={onRetry} disabled={retrying}>
            {retrying ? "Retrying" : "Retry submit"}
          </Button>
        ) : null}
        <Button type="button" variant="outline" onClick={onReset}>
          Create another
        </Button>
      </div>
    </div>
  )
}
