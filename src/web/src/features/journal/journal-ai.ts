import { apiClient } from "@/lib/api-client"
import { API_ENDPOINTS } from "@/lib/api-contracts"
import type { JournalEntry } from "./types"

export async function getAiCoaching(entry: JournalEntry): Promise<string> {
  const isMock = import.meta.env.VITE_ENABLE_MOCKS === "true"
  
  if (isMock) {
    await new Promise(r => setTimeout(r, 2000))
    return `Tutor Analysis: Your notes express feeling "${entry.emotion}", which often precedes impulsive decisions. Your outcome is "${entry.outcome}". Given your attachments, this looks like a classic case of emotional overtrading. I recommend stepping back and setting stricter trailing stops for your next session.`
  }

  try {
    const response = await apiClient.post<{ topic: string; explanation: string; parameters?: Record<string, unknown> }>(API_ENDPOINTS.tutorExplain, {
      topic: "limitations"
    })
    return response.data.explanation
  } catch {
    return "Tutor Analysis unavailable. Please ensure your backend is connected or enable mock mode."
  }
}
