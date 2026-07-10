import { useEffect, useMemo, useState } from "react"
import { useLocation, useNavigate } from "react-router-dom"
import { Plus } from "lucide-react"

import { PageHeader } from "@/components/shared/page-header"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"

import { JournalEntryForm } from "./components/journal-entry-form"
import { JournalEntryList } from "./components/journal-entry-list"
import { deleteJournalEntry, getJournalEntries, saveJournalEntry } from "./journal-storage"
import type { JournalEntry } from "./types"

export default function Journal() {
  const location = useLocation()
  const navigate = useNavigate()
  const [entries, setEntries] = useState<JournalEntry[]>(() => getJournalEntries())
  const [prefill, setPrefill] = useState<Partial<JournalEntry> | undefined>(
    () => (location.state as { journalPrefill?: Partial<JournalEntry> } | null)?.journalPrefill,
  )
  const [isCreating, setIsCreating] = useState(() => Boolean(prefill))
  const [search, setSearch] = useState("")

  // Consume the router state once so a refresh or back-nav does not re-open the form.
  useEffect(() => {
    if ((location.state as { journalPrefill?: unknown } | null)?.journalPrefill) {
      navigate(location.pathname, { replace: true, state: null })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const markedDates = useMemo(() => Array.from(new Set(entries.map((entry) => entry.date))).sort(), [entries])
  const filteredEntries = entries.filter((entry) => {
    const normalized = search.trim().toLowerCase()
    if (!normalized) return true
    return [entry.title, entry.symbol, entry.tradeType, entry.notes, ...entry.tags].some((value) =>
      value.toLowerCase().includes(normalized),
    )
  })

  function refreshEntries() {
    setEntries(getJournalEntries())
  }

  function handleCreate(partialEntry: Partial<JournalEntry>) {
    const now = new Date().toISOString()
    const symbol = partialEntry.symbol ?? ""
    const newEntry: JournalEntry = {
      aiCoaching: null,
      attachments: partialEntry.attachments ?? [],
      createdAt: now,
      date: partialEntry.date ?? now.slice(0, 10),
      emotion: partialEntry.emotion ?? "neutral",
      entryPrice: partialEntry.entryPrice ?? null,
      exitPrice: partialEntry.exitPrice ?? null,
      id: `entry-${Date.now()}`,
      notes: partialEntry.notes ?? "",
      outcome: partialEntry.outcome ?? "pending",
      pnl: partialEntry.pnl ?? null,
      symbol,
      tags: partialEntry.tags ?? [],
      title: partialEntry.title ?? `${symbol} trade`,
      tradeType: partialEntry.tradeType ?? "long",
      updatedAt: now,
    }

    saveJournalEntry(newEntry)
    refreshEntries()
    setIsCreating(false)
  }

  function handleUpdate(updatedEntry: JournalEntry) {
    saveJournalEntry({ ...updatedEntry, updatedAt: new Date().toISOString() })
    refreshEntries()
  }

  function handleDelete(id: string) {
    deleteJournalEntry(id)
    refreshEntries()
  }

  return (
    <div className="space-y-6 pb-6">
      <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
        <PageHeader title="Journal" subtitle="Document trades and receive AI coaching" />
        <Button
          className="gap-2"
          onClick={() => {
            setPrefill(undefined)
            setIsCreating(true)
          }}
          type="button"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          New Entry
        </Button>
      </div>

      <Dialog
        open={isCreating}
        onOpenChange={(open) => {
          setIsCreating(open)
          if (!open) setPrefill(undefined)
        }}
      >
        <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-3xl lg:max-w-4xl">
          <DialogHeader className="pr-8">
            <DialogTitle>New Journal Entry</DialogTitle>
            <DialogDescription>
              Configure a browser-safe trade note. Backend journal persistence is a documented contract gap.
            </DialogDescription>
          </DialogHeader>
          <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-700 dark:text-amber-200">
            Entries are saved to the current local journal fallback until backend creation endpoints are approved.
          </div>
          <JournalEntryForm
            initialEntry={prefill}
            onCancel={() => setIsCreating(false)}
            onSubmit={handleCreate}
            variant="modal"
          />
        </DialogContent>
      </Dialog>

      <div className="grid gap-4 lg:grid-cols-[260px_minmax(0,1fr)]">
        <aside className="rounded-lg border border-border bg-card/70 p-4">
          <h2 className="text-sm font-semibold">Calendar</h2>
          <div className="mt-3 grid gap-2">
            {markedDates.length === 0 ? (
              <p className="text-sm text-muted-foreground">No marked entry dates yet.</p>
            ) : (
              markedDates.map((date) => (
                <div
                  aria-label={`Calendar date ${date} has entries`}
                  className="rounded-lg border border-primary/25 bg-primary/10 px-3 py-2 text-sm font-medium text-primary"
                  key={date}
                >
                  {date}
                </div>
              ))
            )}
          </div>
        </aside>

        <section className="min-w-0 space-y-4">
          <label className="grid gap-1.5 text-xs font-medium text-muted-foreground">
            <span>Search journal</span>
            <input
              aria-label="Search journal"
              className="h-9 rounded-lg border border-border bg-background px-3 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search symbol, notes, tags"
              type="text"
              value={search}
            />
          </label>

          <JournalEntryList
            emptyMessage={entries.length > 0 ? "No journal entries match your filters" : undefined}
            entries={filteredEntries}
            onDelete={handleDelete}
            onUpdate={handleUpdate}
          />
        </section>
      </div>
    </div>
  )
}
