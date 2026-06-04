import { afterEach, describe, expect, it } from "vitest"

import { deleteJournalEntry, getJournalEntries, saveJournalEntry } from "./journal-storage"
import type { JournalEntry } from "./types"

const entry: JournalEntry = {
  aiCoaching: null,
  attachments: [],
  createdAt: "2026-06-03T10:00:00.000Z",
  date: "2026-06-03",
  emotion: "neutral",
  entryPrice: 50000,
  exitPrice: 51200,
  id: "entry-1",
  notes: "Breakout followed the plan.",
  outcome: "profit",
  pnl: 1200,
  symbol: "BTCUSDT",
  tags: ["breakout", "plan"],
  title: "BTCUSDT trade",
  tradeType: "long",
  updatedAt: "2026-06-03T10:00:00.000Z",
}

describe("journal storage", () => {
  afterEach(() => {
    localStorage.clear()
  })

  it("returns an empty list for malformed storage", () => {
    localStorage.setItem("tradingclaw-journal-entries", "{not-json")

    expect(getJournalEntries()).toEqual([])
  })

  it("saves, updates, and deletes extended journal entries", () => {
    saveJournalEntry(entry)
    expect(getJournalEntries()[0]).toMatchObject({ symbol: "BTCUSDT", tags: ["breakout", "plan"] })

    saveJournalEntry({ ...entry, notes: "Updated plan review.", tags: ["review"] })
    expect(getJournalEntries()).toHaveLength(1)
    expect(getJournalEntries()[0]).toMatchObject({ notes: "Updated plan review.", tags: ["review"] })

    deleteJournalEntry(entry.id)
    expect(getJournalEntries()).toEqual([])
  })
})
