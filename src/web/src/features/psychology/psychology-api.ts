import { api } from "@/lib/api-client"
import { API_ENDPOINTS } from "@/lib/api-contracts"

export type Emotion = "greedy" | "frustrated" | "fearful" | "confident" | "neutral"
export type RiskFlag = "fomo" | "revenge" | "behavioral"

export interface PsychologyScore {
  score: number
  state: "scored" | "empty"
  flags: Record<string, number>
  latestEmotion: Emotion | null
}

export interface PsychologyLogInput {
  emotion: Emotion
  flag?: RiskFlag | null
  order_ids?: string[]
  notes?: string | null
}

export async function fetchPsychologyScore(): Promise<PsychologyScore> {
  const raw = await api.get<{
    score: number
    state: "scored" | "empty"
    flags?: Record<string, number>
    latest_emotion?: Emotion | null
  }>(API_ENDPOINTS.psychologyScore)
  return {
    score: raw?.score ?? 0,
    state: raw?.state ?? "empty",
    flags: raw?.flags ?? {},
    latestEmotion: raw?.latest_emotion ?? null,
  }
}

export async function syncPsychologyLog(input: PsychologyLogInput): Promise<void> {
  await api.post(API_ENDPOINTS.psychologyLogs, input)
}
