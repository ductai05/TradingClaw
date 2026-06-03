import type { JournalEntry } from "./types"

const STORAGE_KEY = "tradingclaw-journal-entries"

export function getJournalEntries(): JournalEntry[] {
  try {
    const data = localStorage.getItem(STORAGE_KEY)
    if (!data) return []
    const parsed = JSON.parse(data)
    if (Array.isArray(parsed)) return parsed
    return []
  } catch (e) {
    console.error("Failed to parse journal entries", e)
    return []
  }
}

export function saveJournalEntry(entry: JournalEntry): void {
  const entries = getJournalEntries()
  const existingIndex = entries.findIndex((e) => e.id === entry.id)
  
  if (existingIndex >= 0) {
    entries[existingIndex] = entry
  } else {
    entries.unshift(entry)
  }
  
  localStorage.setItem(STORAGE_KEY, JSON.stringify(entries))
}

export function deleteJournalEntry(id: string): void {
  const entries = getJournalEntries()
  const filtered = entries.filter((e) => e.id !== id)
  localStorage.setItem(STORAGE_KEY, JSON.stringify(filtered))
}
