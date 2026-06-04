import { api } from "@/lib/api-client"
import { API_ENDPOINTS } from "@/lib/api-contracts"

export type NewsSummaryType = "DAILY" | "SPIKE"
export type SentimentLabel = "positive" | "neutral" | "negative"

export interface NewsSummaryItem {
  rank: number
  headline: string
  sentiment_label: SentimentLabel
  fact_score: string | number
  importance_score: string | number
  summary_text: string
}

export interface NewsSummary {
  summary_type: NewsSummaryType
  generated_at: string
  status: "READY" | "PARTIAL" | "FAILED"
  items: NewsSummaryItem[]
}

export async function getLatestNewsSummary(summaryType: NewsSummaryType = "DAILY") {
  return api.get<NewsSummary>(API_ENDPOINTS.latestNewsSummary, {
    params: { summary_type: summaryType },
  })
}
