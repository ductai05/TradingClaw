import { type FormEvent, useState } from "react"

import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"

import type { JournalEntry } from "../types"

type JournalEntryFormField = "date" | "entryPrice" | "exitPrice" | "notes" | "pnl" | "symbol"
type JournalEntryFormErrors = Partial<Record<JournalEntryFormField, string>>

interface JournalEntryFormProps {
  initialEntry?: Partial<JournalEntry>
  onCancel: () => void
  onSubmit: (entry: Partial<JournalEntry>) => void
  submitLabel?: string
  variant?: "card" | "modal"
}

function numberToInput(value: number | null | undefined) {
  return value != null && Number.isFinite(value) ? String(value) : ""
}

const inputClass =
  "h-9 rounded-lg border border-border bg-background px-3 text-sm focus:outline-none focus:ring-1 focus:ring-primary"
const textareaClass =
  "min-h-[100px] w-full resize-y rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-primary"
const errorClass = "text-xs font-medium text-destructive"

function inputClasses(hasError: boolean, extra = "") {
  return `${inputClass} ${hasError ? "border-destructive focus:ring-destructive" : ""} ${extra}`.trim()
}

function textareaClasses(hasError: boolean) {
  return `${textareaClass} ${hasError ? "border-destructive focus:ring-destructive" : ""}`.trim()
}

function fieldDescriptionId(field: JournalEntryFormField) {
  return `journal-${field}-error`
}

function FieldError({ field, message }: { field: JournalEntryFormField; message?: string }) {
  if (!message) return null
  return (
    <span className={errorClass} id={fieldDescriptionId(field)} role="alert">
      {message}
    </span>
  )
}

function parseOptionalNumber(
  field: Extract<JournalEntryFormField, "entryPrice" | "exitPrice" | "pnl">,
  label: string,
  value: string,
  errors: JournalEntryFormErrors,
) {
  const trimmed = value.trim()
  if (!trimmed) return null

  const parsed = Number(trimmed)
  if (!Number.isFinite(parsed)) {
    errors[field] = `${label} must be a valid number.`
    return null
  }

  return parsed
}

export function JournalEntryForm({
  initialEntry,
  onCancel,
  onSubmit,
  submitLabel = "Save Entry",
  variant = "card",
}: JournalEntryFormProps) {
  const [date, setDate] = useState(() => initialEntry?.date ?? new Date().toISOString().slice(0, 10))
  const [emotion, setEmotion] = useState<JournalEntry["emotion"]>(initialEntry?.emotion ?? "neutral")
  const [entryPrice, setEntryPrice] = useState(() => numberToInput(initialEntry?.entryPrice))
  const [errors, setErrors] = useState<JournalEntryFormErrors>({})
  const [exitPrice, setExitPrice] = useState(() => numberToInput(initialEntry?.exitPrice))
  const [notes, setNotes] = useState(initialEntry?.notes ?? "")
  const [outcome, setOutcome] = useState<JournalEntry["outcome"]>(initialEntry?.outcome ?? "pending")
  const [pnl, setPnl] = useState(() => numberToInput(initialEntry?.pnl))
  const [symbol, setSymbol] = useState(initialEntry?.symbol ?? "")
  const [tags, setTags] = useState(() => initialEntry?.tags?.join(", ") ?? "")
  const [tradeType, setTradeType] = useState<JournalEntry["tradeType"]>(initialEntry?.tradeType ?? "long")

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const nextErrors: JournalEntryFormErrors = {}
    const normalizedSymbol = symbol.trim().toUpperCase()
    const trimmedNotes = notes.trim()
    const parsedEntryPrice = parseOptionalNumber("entryPrice", "Entry price", entryPrice, nextErrors)
    const parsedExitPrice = parseOptionalNumber("exitPrice", "Exit price", exitPrice, nextErrors)
    const parsedPnl = parseOptionalNumber("pnl", "PnL", pnl, nextErrors)

    if (!date) nextErrors.date = "Date is required."
    if (!normalizedSymbol) nextErrors.symbol = "Symbol is required."
    if (!trimmedNotes) nextErrors.notes = "Notes are required."

    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    onSubmit({
      attachments: [],
      date,
      emotion,
      entryPrice: parsedEntryPrice,
      exitPrice: parsedExitPrice,
      notes: trimmedNotes,
      outcome,
      pnl: parsedPnl,
      symbol: normalizedSymbol,
      tags: tags
        .split(",")
        .map((tag) => tag.trim())
        .filter(Boolean),
      title: `${normalizedSymbol} trade`,
      tradeType,
    })
  }

  const form = (
    <form className="space-y-4" noValidate onSubmit={handleSubmit}>
      <div className="grid gap-4 md:grid-cols-3">
        <div className="grid gap-2">
          <label className="text-sm font-medium" htmlFor="journal-date">
            Date
          </label>
          <input
            aria-describedby={errors.date ? fieldDescriptionId("date") : undefined}
            aria-invalid={Boolean(errors.date)}
            className={inputClasses(Boolean(errors.date))}
            id="journal-date"
            onChange={(event) => setDate(event.target.value)}
            required
            type="date"
            value={date}
          />
          <FieldError field="date" message={errors.date} />
        </div>

        <div className="grid gap-2">
          <label className="text-sm font-medium" htmlFor="journal-symbol">
            Symbol
          </label>
          <input
            aria-describedby={errors.symbol ? fieldDescriptionId("symbol") : undefined}
            aria-invalid={Boolean(errors.symbol)}
            className={inputClasses(Boolean(errors.symbol), "uppercase")}
            id="journal-symbol"
            onChange={(event) => setSymbol(event.target.value)}
            placeholder="BTCUSDT"
            required
            type="text"
            value={symbol}
          />
          <FieldError field="symbol" message={errors.symbol} />
        </div>

        <div className="grid gap-2">
          <label className="text-sm font-medium" htmlFor="journal-type">
            Type
          </label>
          <select
            className={inputClass}
            id="journal-type"
            onChange={(event) => setTradeType(event.target.value as JournalEntry["tradeType"])}
            value={tradeType}
          >
            <option value="long">Long</option>
            <option value="short">Short</option>
            <option value="note">Note</option>
          </select>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <div className="grid gap-2">
          <label className="text-sm font-medium" htmlFor="journal-entry-price">
            Entry price
          </label>
          <input
            aria-describedby={errors.entryPrice ? fieldDescriptionId("entryPrice") : undefined}
            aria-invalid={Boolean(errors.entryPrice)}
            className={inputClasses(Boolean(errors.entryPrice))}
            id="journal-entry-price"
            inputMode="decimal"
            onChange={(event) => setEntryPrice(event.target.value)}
            type="text"
            value={entryPrice}
          />
          <FieldError field="entryPrice" message={errors.entryPrice} />
        </div>

        <div className="grid gap-2">
          <label className="text-sm font-medium" htmlFor="journal-exit-price">
            Exit price
          </label>
          <input
            aria-describedby={errors.exitPrice ? fieldDescriptionId("exitPrice") : undefined}
            aria-invalid={Boolean(errors.exitPrice)}
            className={inputClasses(Boolean(errors.exitPrice))}
            id="journal-exit-price"
            inputMode="decimal"
            onChange={(event) => setExitPrice(event.target.value)}
            type="text"
            value={exitPrice}
          />
          <FieldError field="exitPrice" message={errors.exitPrice} />
        </div>

        <div className="grid gap-2">
          <label className="text-sm font-medium" htmlFor="journal-pnl">
            PnL
          </label>
          <input
            aria-describedby={errors.pnl ? fieldDescriptionId("pnl") : undefined}
            aria-invalid={Boolean(errors.pnl)}
            className={inputClasses(Boolean(errors.pnl))}
            id="journal-pnl"
            inputMode="decimal"
            onChange={(event) => setPnl(event.target.value)}
            type="text"
            value={pnl}
          />
          <FieldError field="pnl" message={errors.pnl} />
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="grid gap-2">
          <label className="text-sm font-medium" htmlFor="journal-emotion">
            Emotion
          </label>
          <select
            className={inputClass}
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
        </div>

        <div className="grid gap-2">
          <label className="text-sm font-medium" htmlFor="journal-outcome">
            Trade Outcome
          </label>
          <select
            className={inputClass}
            id="journal-outcome"
            onChange={(event) => setOutcome(event.target.value as JournalEntry["outcome"])}
            value={outcome}
          >
            <option value="pending">Pending</option>
            <option value="profit">Profit</option>
            <option value="loss">Loss</option>
            <option value="breakeven">Break-even</option>
          </select>
        </div>
      </div>

      <div className="grid gap-2">
        <label className="text-sm font-medium" htmlFor="journal-notes">
          Notes
        </label>
        <textarea
          aria-describedby={errors.notes ? fieldDescriptionId("notes") : undefined}
          aria-invalid={Boolean(errors.notes)}
          className={textareaClasses(Boolean(errors.notes))}
          id="journal-notes"
          onChange={(event) => setNotes(event.target.value)}
          placeholder="What did you do? Why? What could be better next time?"
          required
          value={notes}
        />
        <FieldError field="notes" message={errors.notes} />
      </div>

      <div className="grid gap-2">
        <label className="text-sm font-medium" htmlFor="journal-tags">
          Tags
        </label>
        <input
          className={inputClass}
          id="journal-tags"
          onChange={(event) => setTags(event.target.value)}
          placeholder="breakout, plan"
          type="text"
          value={tags}
        />
      </div>

      <div className="flex justify-end gap-2 pt-2">
        <Button onClick={onCancel} type="button" variant="ghost">
          Cancel
        </Button>
        <Button type="submit">{submitLabel}</Button>
      </div>
    </form>
  )

  if (variant === "modal") {
    return form
  }

  return (
    <Card className="border-primary/20 shadow-lg">
      <CardContent className="pt-6">{form}</CardContent>
    </Card>
  )
}
