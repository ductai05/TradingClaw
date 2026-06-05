import { EmptyState } from "@/components/shared/empty-state"
import { BookOpen } from "lucide-react"

import { JournalEntryCard } from "./journal-entry-card"
import type { JournalEntry } from "../types"

interface JournalEntryListProps {
  emptyMessage?: string
  entries: JournalEntry[]
  onDelete: (id: string) => void
  onUpdate: (entry: JournalEntry) => void
}

export function JournalEntryList({ emptyMessage, entries, onDelete, onUpdate }: JournalEntryListProps) {
  if (entries.length === 0) {
    return (
      <EmptyState
        description={emptyMessage ? "Adjust the search text or filters to recover entries." : "Click 'New Entry' to document your first trade setup or reflection."}
        icon={BookOpen}
        title={emptyMessage ?? "No journal entries yet"}
      />
    )
  }

  return (
    <div className="space-y-4">
      {entries.map((entry) => (
        <JournalEntryCard key={entry.id} entry={entry} onDelete={onDelete} onUpdate={onUpdate} />
      ))}
    </div>
  )
}
