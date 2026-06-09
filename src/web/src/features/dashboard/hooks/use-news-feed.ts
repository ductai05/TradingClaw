import { useQuery } from "@tanstack/react-query"
import { getDashboardNews } from "../dashboard-api"
import type { MlSentimentLabel } from "../../ml/ml-api"

export interface NewsArticle {
  id: string
  title: string
  snippet: string
  summary?: string | null
  source: string
  url: string
  publishedAt: string
  sentiment: MlSentimentLabel
  confidence: number | null
  mentionedAssets: string[]
}

export function useNewsFeed(): NewsArticle[] {
  const { data } = useQuery({
    queryKey: ["dashboard", "news"],
    queryFn: () => getDashboardNews(),
    refetchInterval: 30_000, // Poll every 30 seconds
    retry: false,
  })

  return (
    data?.articles.map((art) => ({
      ...art,
      confidence: art.confidence ?? null,
    })) ?? []
  )
}
