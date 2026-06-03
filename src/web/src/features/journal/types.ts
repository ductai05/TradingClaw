export interface JournalAttachment {
  type: 'bot' | 'alert' | 'report' | 'signal'
  label: string
  data: Record<string, unknown>
  timestamp: string
}

export interface JournalEntry {
  id: string
  title: string
  date: string
  notes: string
  emotion: 'confident' | 'fearful' | 'greedy' | 'neutral' | 'frustrated'
  outcome: 'profit' | 'loss' | 'breakeven' | 'pending'
  attachments: JournalAttachment[]
  aiCoaching: string | null
  createdAt: string
  updatedAt: string
}
