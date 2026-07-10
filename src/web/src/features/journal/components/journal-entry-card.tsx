import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { GraduationCap, Loader2, Pencil, RefreshCw, Sparkles, Trash2 } from "lucide-react"

import { getTutorFeedback } from "../journal-ai"
import { JournalEntryForm } from "./journal-entry-form"
import type { JournalEntry, TutorFeedback } from "../types"

interface JournalEntryCardProps {
  entry: JournalEntry
  onDelete: (id: string) => void
  onUpdate: (entry: JournalEntry) => void
}

const outcomeColors: Record<JournalEntry["outcome"], string> = {
  breakeven: "text-amber-500 bg-amber-500/10",
  loss: "text-rose-500 bg-rose-500/10",
  pending: "text-muted-foreground bg-muted",
  profit: "text-emerald-500 bg-emerald-500/10",
}

function formatNumber(value: number | null) {
  if (value === null || !Number.isFinite(value)) return "--"
  return value.toLocaleString(undefined, { maximumFractionDigits: 2 })
}

export function JournalEntryCard({ entry, onDelete, onUpdate }: JournalEntryCardProps) {
  const [feedback, setFeedback] = useState<TutorFeedback | null>(
    entry.aiCoaching ? { feedback: entry.aiCoaching, recommendations: [] } : null,
  )
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [isEditing, setIsEditing] = useState(false)

  const placeholder = `Review ${entry.symbol || "this trade"} ${entry.tradeType} against the original plan. Tags: ${entry.tags.length > 0 ? entry.tags.join(", ") : "none"}.`

  function handleEditSubmit(partial: Partial<JournalEntry>) {
    // Preserve fields the form does not manage (id/createdAt/coaching/attachments).
    onUpdate({
      ...entry,
      ...partial,
      aiCoaching: entry.aiCoaching,
      attachments: entry.attachments,
      updatedAt: new Date().toISOString(),
    })
    setIsEditing(false)
  }

  if (isEditing) {
    return (
      <Card className="border border-primary/25 bg-card/80 shadow-sm">
        <CardContent className="space-y-4 p-5">
          <h3 className="text-sm font-semibold">Edit entry</h3>
          <JournalEntryForm
            initialEntry={entry}
            onCancel={() => setIsEditing(false)}
            onSubmit={handleEditSubmit}
            submitLabel="Update Entry"
            variant="modal"
          />
        </CardContent>
      </Card>
    )
  }

  async function handleGenerate() {
    try {
      setLoading(true)
      setError(null)
      const result = await getTutorFeedback(entry)
      setFeedback(result)
      // Persist the coaching text so it survives reloads (local journal store).
      onUpdate({ ...entry, aiCoaching: result.feedback })
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Unable to load tutor feedback.")
    } finally {
      setLoading(false)
    }
  }

  return (
    <Card className="border border-glass-border bg-card/80 shadow-sm transition-colors hover:border-primary/25">
      <CardContent className="space-y-4 p-5">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h3 className="font-semibold">{entry.title}</h3>
            <p className="mt-1 text-xs text-muted-foreground">{entry.date}</p>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs capitalize text-muted-foreground">{entry.tradeType}</span>
            <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${outcomeColors[entry.outcome]}`}>
              {entry.outcome.toUpperCase()}
            </span>
            <Button
              aria-label={`Edit ${entry.title}`}
              className="h-8 w-8 text-muted-foreground hover:text-primary"
              onClick={() => setIsEditing(true)}
              size="icon"
              type="button"
              variant="ghost"
            >
              <Pencil className="h-4 w-4" aria-hidden="true" />
            </Button>
            <Button
              aria-label={`Delete ${entry.title}`}
              className="h-8 w-8 text-muted-foreground hover:text-rose-500"
              onClick={() => onDelete(entry.id)}
              size="icon"
              type="button"
              variant="ghost"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
            </Button>
          </div>
        </div>

        <p className="whitespace-pre-wrap text-sm text-muted-foreground">{entry.notes}</p>

        <div className="grid gap-2 rounded-lg border border-border/70 bg-background/50 p-3 text-sm sm:grid-cols-3">
          <div><span className="text-muted-foreground">Entry</span><p>{formatNumber(entry.entryPrice)}</p></div>
          <div><span className="text-muted-foreground">Exit</span><p>{formatNumber(entry.exitPrice)}</p></div>
          <div><span className="text-muted-foreground">PnL</span><p>{formatNumber(entry.pnl)}</p></div>
        </div>

        {entry.tags.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {entry.tags.map((tag) => (
              <span className="rounded-full border border-border bg-muted px-2 py-0.5 text-xs" key={tag}>{tag}</span>
            ))}
          </div>
        ) : null}

        <div className="rounded-lg border border-border bg-muted/30 p-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <GraduationCap className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
              <div className="space-y-1">
                <h4 className="text-sm font-semibold">Tutor Feedback</h4>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {feedback ? feedback.feedback : placeholder}
                </p>
              </div>
            </div>
            <Button
              aria-label={feedback ? "Regenerate tutor feedback" : "Get tutor feedback"}
              className="shrink-0 gap-1.5"
              disabled={loading}
              onClick={handleGenerate}
              size="sm"
              type="button"
              variant="outline"
            >
              {loading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : feedback ? (
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              {feedback ? "Regenerate" : "Get feedback"}
            </Button>
          </div>

          {feedback && feedback.recommendations.length > 0 ? (
            <ul className="mt-3 list-disc space-y-1 pl-9 text-sm text-muted-foreground">
              {feedback.recommendations.map((rec, i) => (
                <li key={i}>{rec}</li>
              ))}
            </ul>
          ) : null}

          {error ? (
            <p className="mt-3 pl-9 text-sm text-rose-500">Failed to load feedback: {error}</p>
          ) : null}
        </div>
      </CardContent>
    </Card>
  )
}
