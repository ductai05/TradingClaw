import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import type { JournalEntry } from "../types"

interface JournalEntryFormProps {
  onSubmit: (entry: Partial<JournalEntry>) => void
  onCancel: () => void
}

export function JournalEntryForm({ onSubmit, onCancel }: JournalEntryFormProps) {
  const [title, setTitle] = useState("")
  const [notes, setNotes] = useState("")
  const [emotion, setEmotion] = useState<JournalEntry["emotion"]>("neutral")
  const [outcome, setOutcome] = useState<JournalEntry["outcome"]>("pending")

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim()) return
    onSubmit({ title, notes, emotion, outcome, attachments: [] })
  }

  return (
    <Card className="border-primary/20 shadow-lg">
      <CardContent className="pt-6">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <label className="text-sm font-medium">Entry Title</label>
            <input 
              type="text" 
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full bg-background border border-border rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-primary"
              placeholder="E.g., Volatility spike trade setup..."
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Emotion</label>
              <select 
                value={emotion}
                onChange={(e) => setEmotion(e.target.value as JournalEntry["emotion"])}
                className="w-full bg-background border border-border rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-primary"
              >
                <option value="confident">😎 Confident</option>
                <option value="fearful">😨 Fearful</option>
                <option value="greedy">🤑 Greedy</option>
                <option value="neutral">😐 Neutral</option>
                <option value="frustrated">😤 Frustrated</option>
              </select>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Trade Outcome</label>
              <select 
                value={outcome}
                onChange={(e) => setOutcome(e.target.value as JournalEntry["outcome"])}
                className="w-full bg-background border border-border rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-primary"
              >
                <option value="pending">Pending</option>
                <option value="profit">Profit</option>
                <option value="loss">Loss</option>
                <option value="breakeven">Break-even</option>
              </select>
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">Notes & Lessons</label>
            <textarea 
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full bg-background border border-border rounded-md px-3 py-2 text-sm min-h-[100px] resize-y focus:outline-none focus:ring-1 focus:ring-primary"
              placeholder="What did you do? Why? What could be better next time?"
            />
          </div>

          <div className="flex gap-2 justify-end pt-2">
            <Button type="button" variant="ghost" onClick={onCancel}>Cancel</Button>
            <Button type="submit">Save Entry</Button>
          </div>
        </form>
      </CardContent>
    </Card>
  )
}
