import { useState, useEffect } from 'react'
import { PageHeader } from '@/components/shared/page-header'
import { Button } from '@/components/ui/button'
import { Plus } from 'lucide-react'
import { JournalEntryForm } from './components/journal-entry-form'
import { JournalEntryList } from './components/journal-entry-list'
import { getJournalEntries, saveJournalEntry, deleteJournalEntry } from './journal-storage'
import type { JournalEntry } from './types'

export default function Journal() {
  const [entries, setEntries] = useState<JournalEntry[]>([])
  const [isCreating, setIsCreating] = useState(false)

  useEffect(() => {
    setEntries(getJournalEntries())
  }, [])

  const handleCreate = (partialEntry: Partial<JournalEntry>) => {
    const newEntry: JournalEntry = {
      id: `entry-${Date.now()}`,
      title: partialEntry.title || "Untitled",
      notes: partialEntry.notes || "",
      emotion: partialEntry.emotion || "neutral",
      outcome: partialEntry.outcome || "pending",
      attachments: partialEntry.attachments || [],
      aiCoaching: null,
      date: new Date().toISOString(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }
    
    saveJournalEntry(newEntry)
    setEntries(getJournalEntries())
    setIsCreating(false)
  }

  const handleUpdate = (updatedEntry: JournalEntry) => {
    saveJournalEntry(updatedEntry)
    setEntries(getJournalEntries())
  }

  const handleDelete = (id: string) => {
    deleteJournalEntry(id)
    setEntries(getJournalEntries())
  }

  return (
    <div className="space-y-6 max-w-4xl mx-auto pb-6">
      <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
        <PageHeader title="Journal" subtitle="Document trades and receive AI coaching" />
        <Button onClick={() => setIsCreating(true)} disabled={isCreating} className="gap-2">
          <Plus className="h-4 w-4" />
          New Entry
        </Button>
      </div>

      {isCreating && (
        <div className="mb-6 animate-in slide-in-from-top-2">
          <JournalEntryForm onSubmit={handleCreate} onCancel={() => setIsCreating(false)} />
        </div>
      )}

      <JournalEntryList 
        entries={entries} 
        onDelete={handleDelete} 
        onUpdate={handleUpdate} 
      />
    </div>
  )
}
