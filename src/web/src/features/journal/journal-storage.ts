import type { JournalEntry } from "./types"

const STORAGE_KEY = "tradingclaw-journal-entries"

export function getJournalEntries(): JournalEntry[] {
  try {
    const data = localStorage.getItem(STORAGE_KEY)
    if (!data) return []
    const parsed = JSON.parse(data)
    if (!Array.isArray(parsed)) return []
    return parsed.filter((entry) => entry && typeof entry.id === "string")
  } catch {
    return []
  }
}

export function saveJournalEntry(entry: JournalEntry): void {
  const entries = getJournalEntries()
  const existingIndex = entries.findIndex((existing) => existing.id === entry.id)

  if (existingIndex >= 0) {
    entries[existingIndex] = entry
  } else {
    entries.unshift(entry)
  }

  localStorage.setItem(STORAGE_KEY, JSON.stringify(entries))
}

export function deleteJournalEntry(id: string): void {
  const entries = getJournalEntries()
  localStorage.setItem(STORAGE_KEY, JSON.stringify(entries.filter((entry) => entry.id !== id)))
}
