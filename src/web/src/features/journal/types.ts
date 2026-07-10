export interface JournalAttachment {
  data: Record<string, unknown>
  label: string
  timestamp: string
  type: "bot" | "alert" | "report" | "signal"
}

export interface TutorFeedback {
  feedback: string
  recommendations: string[]
  signal?: "Bullish" | "Bearish" | "Neutral" | null
  generatedVia?: "llm" | "fallback"
}

export interface JournalEntry {
  aiCoaching: string | null
  attachments: JournalAttachment[]
  createdAt: string
  date: string
  emotion: "confident" | "fearful" | "greedy" | "neutral" | "frustrated"
  entryPrice: number | null
  exitPrice: number | null
  id: string
  notes: string
  outcome: "profit" | "loss" | "breakeven" | "pending"
  pnl: number | null
  symbol: string
  tags: string[]
  title: string
  tradeType: "long" | "short" | "note"
  updatedAt: string
}
