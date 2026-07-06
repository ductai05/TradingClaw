export interface TutorExplanation {
  explanation: string
  recommendations?: string[]
  severity?: string
  alertId?: string
  topic?: string
  parameters?: Record<string, unknown>
}

// Raw shape returned by the backend rule-based tutor endpoint (/tutor/explain).
export interface TutorExplainResponse {
  topic: string
  explanation: string
  parameters?: Record<string, unknown> | null
}
