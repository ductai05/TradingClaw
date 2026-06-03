import { useState } from "react"

import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"

import type { JournalEntry } from "../types"

interface JournalEntryFormProps {
  onCancel: () => void
  onSubmit: (entry: Partial<JournalEntry>) => void
}

export function JournalEntryForm({ onCancel, onSubmit }: JournalEntryFormProps) {
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10))
  const [emotion, setEmotion] = useState<JournalEntry["emotion"]>("neutral")
  const [entryPrice, setEntryPrice] = useState("")
  const [exitPrice, setExitPrice] = useState("")
  const [notes, setNotes] = useState("")
  const [outcome, setOutcome] = useState<JournalEntry["outcome"]>("pending")
  const [pnl, setPnl] = useState("")
  const [symbol, setSymbol] = useState("")
  const [tags, setTags] = useState("")
  const [tradeType, setTradeType] = useState<JournalEntry["tradeType"]>("long")

  function numberOrNull(value: string) {
    if (!value.trim()) return null
    const parsed = Number(value)
    return Number.isFinite(parsed) ? parsed : null
  }

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault()
    const normalizedSymbol = symbol.trim().toUpperCase()
    if (!date || !normalizedSymbol || !notes.trim()) return

    onSubmit({
      attachments: [],
      date,
      emotion,
      entryPrice: numberOrNull(entryPrice),
      exitPrice: numberOrNull(exitPrice),
      notes,
      outcome,
      pnl: numberOrNull(pnl),
      symbol: normalizedSymbol,
      tags: tags.split(",").map((tag) => tag.trim()).filter(Boolean),
      title: `${normalizedSymbol} trade`,
      tradeType,
    })
  }

  return (
    <Card className="border-primary/20 shadow-lg">
      <CardContent className="pt-6">
        <form className="space-y-4" onSubmit={handleSubmit}>
          <div className="grid gap-4 md:grid-cols-3">
            <label className="grid gap-2 text-sm font-medium" htmlFor="journal-date">
              Date
              <input
                className="h-9 rounded-lg border border-border bg-background px-3 text-sm focus:outline-none focus:ring-1 focus:ring-primary"
                id="journal-date"
                onChange={(event) => setDate(event.target.value)}
                required
                type="date"
                value={date}
              />
            </label>

            <label className="grid gap-2 text-sm font-medium" htmlFor="journal-symbol">
              Symbol
              <input
                className="h-9 rounded-lg border border-border bg-background px-3 text-sm uppercase focus:outline-none focus:ring-1 focus:ring-primary"
                id="journal-symbol"
                onChange={(event) => setSymbol(event.target.value)}
                placeholder="BTCUSDT"
                required
                type="text"
                value={symbol}
              />
            </label>

            <label className="grid gap-2 text-sm font-medium" htmlFor="journal-type">
              Type
              <select
                className="h-9 rounded-lg border border-border bg-background px-3 text-sm focus:outline-none focus:ring-1 focus:ring-primary"
                id="journal-type"
                onChange={(event) => setTradeType(event.target.value as JournalEntry["tradeType"])}
                value={tradeType}
              >
                <option value="long">Long</option>
                <option value="short">Short</option>
                <option value="note">Note</option>
              </select>
            </label>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            <label className="grid gap-2 text-sm font-medium" htmlFor="journal-entry-price">
              Entry price
              <input
                className="h-9 rounded-lg border border-border bg-background px-3 text-sm focus:outline-none focus:ring-1 focus:ring-primary"
                id="journal-entry-price"
                inputMode="decimal"
                onChange={(event) => setEntryPrice(event.target.value)}
                type="text"
                value={entryPrice}
              />
            </label>

            <label className="grid gap-2 text-sm font-medium" htmlFor="journal-exit-price">
              Exit price
              <input
                className="h-9 rounded-lg border border-border bg-background px-3 text-sm focus:outline-none focus:ring-1 focus:ring-primary"
                id="journal-exit-price"
                inputMode="decimal"
                onChange={(event) => setExitPrice(event.target.value)}
                type="text"
                value={exitPrice}
              />
            </label>

            <label className="grid gap-2 text-sm font-medium" htmlFor="journal-pnl">
              PnL
              <input
                className="h-9 rounded-lg border border-border bg-background px-3 text-sm focus:outline-none focus:ring-1 focus:ring-primary"
                id="journal-pnl"
                inputMode="decimal"
                onChange={(event) => setPnl(event.target.value)}
                type="text"
                value={pnl}
              />
            </label>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <label className="grid gap-2 text-sm font-medium" htmlFor="journal-emotion">
              Emotion
              <select
                className="h-9 rounded-lg border border-border bg-background px-3 text-sm focus:outline-none focus:ring-1 focus:ring-primary"
                id="journal-emotion"
                onChange={(event) => setEmotion(event.target.value as JournalEntry["emotion"])}
                value={emotion}
              >
                <option value="confident">Confident</option>
                <option value="fearful">Fearful</option>
                <option value="greedy">Greedy</option>
                <option value="neutral">Neutral</option>
                <option value="frustrated">Frustrated</option>
              </select>
            </label>

            <label className="grid gap-2 text-sm font-medium" htmlFor="journal-outcome">
              Trade Outcome
              <select
                className="h-9 rounded-lg border border-border bg-background px-3 text-sm focus:outline-none focus:ring-1 focus:ring-primary"
                id="journal-outcome"
                onChange={(event) => setOutcome(event.target.value as JournalEntry["outcome"])}
                value={outcome}
              >
                <option value="pending">Pending</option>
                <option value="profit">Profit</option>
                <option value="loss">Loss</option>
                <option value="breakeven">Break-even</option>
              </select>
            </label>
          </div>

          <label className="grid gap-2 text-sm font-medium" htmlFor="journal-notes">
            Notes
            <textarea
              className="min-h-[100px] w-full resize-y rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-primary"
              id="journal-notes"
              onChange={(event) => setNotes(event.target.value)}
              placeholder="What did you do? Why? What could be better next time?"
              required
              value={notes}
            />
          </label>

          <label className="grid gap-2 text-sm font-medium" htmlFor="journal-tags">
            Tags
            <input
              className="h-9 rounded-lg border border-border bg-background px-3 text-sm focus:outline-none focus:ring-1 focus:ring-primary"
              id="journal-tags"
              onChange={(event) => setTags(event.target.value)}
              placeholder="breakout, plan"
              type="text"
              value={tags}
            />
          </label>

          <div className="flex justify-end gap-2 pt-2">
            <Button onClick={onCancel} type="button" variant="ghost">Cancel</Button>
            <Button type="submit">Save Entry</Button>
          </div>
        </form>
      </CardContent>
    </Card>
  )
}
