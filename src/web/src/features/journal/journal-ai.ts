import { api } from "@/lib/api-client"
import { API_ENDPOINTS } from "@/lib/api-contracts"
import type { JournalEntry, TutorFeedback } from "./types"

interface TutorFeedbackResponse {
  context: string
  feedback: string
  recommendations: string[]
  signal?: "Bullish" | "Bearish" | "Neutral" | null
  generated_via?: "llm" | "fallback"
}

/**
 * Request LLM-backed tutor coaching for a journal entry.
 * Falls back to a deterministic message if the backend is unreachable.
 */
export async function getTutorFeedback(entry: JournalEntry): Promise<TutorFeedback> {
  const isMock = import.meta.env.VITE_ENABLE_MOCKS === "true"

  if (isMock) {
    await new Promise((r) => setTimeout(r, 1200))
    return {
      feedback: `You logged a ${entry.outcome} outcome on ${entry.symbol} while feeling "${entry.emotion}". Emotions like this often precede impulsive decisions — focus on whether you followed your plan, not just the result.`,
      recommendations: [
        "Write down the exact rule you followed or broke on this trade.",
        "Set a predefined stop and target before your next entry.",
      ],
      generatedVia: "fallback",
    }
  }

  const data = await api.post<TutorFeedbackResponse>(API_ENDPOINTS.tutorFeedback, {
    context: "journal_feedback",
    symbol: entry.symbol || null,
    emotion: entry.emotion,
    outcome: entry.outcome,
    trade_type: entry.tradeType,
    notes: entry.notes,
    pnl: entry.pnl,
  })

  return {
    feedback: data.feedback,
    recommendations: data.recommendations ?? [],
    signal: data.signal ?? null,
    generatedVia: data.generated_via,
  }
}

/** Backwards-compatible helper returning only the coaching text. */
export async function getAiCoaching(entry: JournalEntry): Promise<string> {
  try {
    const result = await getTutorFeedback(entry)
    return result.feedback
  } catch {
    return "Tutor feedback is unavailable. Please ensure your backend is connected or enable mock mode."
  }
}
