import { JournalEntryCard } from "./journal-entry-card"
import { EmptyState } from "@/components/shared/empty-state"
import { BookOpen } from "lucide-react"
import type { JournalEntry } from "../types"

interface JournalEntryListProps {
  entries: JournalEntry[]
  onDelete: (id: string) => void
  onUpdate: (entry: JournalEntry) => void
}

export function JournalEntryList({ entries, onDelete, onUpdate }: JournalEntryListProps) {
  if (entries.length === 0) {
    return (
      <EmptyState
        icon={BookOpen}
        title="No journal entries yet"
        description="Click 'New Entry' to document your first trade setup or reflection."
      />
    )
  }

  return (
    <div className="space-y-4">
      {entries.map((entry) => (
        <JournalEntryCard 
          key={entry.id} 
          entry={entry} 
          onDelete={onDelete} 
          onUpdate={onUpdate} 
        />
      ))}
    </div>
  )
}
