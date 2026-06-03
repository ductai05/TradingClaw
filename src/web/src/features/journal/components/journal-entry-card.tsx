import { useState } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { GraduationCap, Loader2, Trash2 } from "lucide-react"
import type { JournalEntry } from "../types"
import { getAiCoaching } from "../journal-ai"

interface JournalEntryCardProps {
  entry: JournalEntry
  onDelete: (id: string) => void
  onUpdate: (entry: JournalEntry) => void
}

const emotionEmoji: Record<string, string> = {
  confident: "😎", fearful: "😨", greedy: "🤑", neutral: "😐", frustrated: "😤"
}
const outcomeColors: Record<string, string> = {
  profit: "text-emerald-500 bg-emerald-500/10",
  loss: "text-rose-500 bg-rose-500/10",
  breakeven: "text-amber-500 bg-amber-500/10",
  pending: "text-muted-foreground bg-muted"
}

export function JournalEntryCard({ entry, onDelete, onUpdate }: JournalEntryCardProps) {
  const [loadingAi, setLoadingAi] = useState(false)

  const handleGetCoaching = async () => {
    if (entry.aiCoaching) return
    setLoadingAi(true)
    const coaching = await getAiCoaching(entry)
    onUpdate({ ...entry, aiCoaching: coaching, updatedAt: new Date().toISOString() })
    setLoadingAi(false)
  }

  return (
    <Card className="hover:border-primary/20 transition-colors shadow-sm">
      <CardContent className="p-5 space-y-4">
        <div className="flex justify-between items-start gap-4">
          <div>
            <h3 className="font-semibold">{entry.title}</h3>
            <p className="text-xs text-muted-foreground mt-1">
              {new Date(entry.createdAt).toLocaleString()}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-lg" title={entry.emotion}>{emotionEmoji[entry.emotion]}</span>
            <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${outcomeColors[entry.outcome]}`}>
              {entry.outcome.toUpperCase()}
            </span>
            <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-rose-500" onClick={() => onDelete(entry.id)}>
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {entry.notes && (
          <p className="text-sm text-muted-foreground whitespace-pre-wrap">{entry.notes}</p>
        )}

        <div className="pt-2">
          {!entry.aiCoaching && (
            <Button 
              variant="outline" 
              size="sm" 
              onClick={handleGetCoaching} 
              disabled={loadingAi}
              className="gap-2"
            >
              {loadingAi ? <Loader2 className="h-3 w-3 animate-spin" /> : <GraduationCap className="h-3 w-3 text-primary" />}
              Get Tutor Coaching
            </Button>
          )}

          {entry.aiCoaching && (
            <div className="mt-2 p-4 bg-muted/30 border border-border rounded-lg">
              <div className="flex items-start gap-3">
                <GraduationCap className="h-5 w-5 text-primary shrink-0 mt-0.5" />
                <div className="space-y-1 flex-1">
                  <h4 className="text-sm font-semibold">Tutor Feedback</h4>
                  <p className="text-sm text-muted-foreground leading-relaxed">{entry.aiCoaching}</p>
                </div>
              </div>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
