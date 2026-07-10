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

const newsQueryOptions = {
  queryKey: ["dashboard", "news"],
  queryFn: () => getDashboardNews(),
  refetchInterval: 30_000, // Poll every 30 seconds
  retry: false,
} as const

export function useNewsFeed(): NewsArticle[] {
  const { data } = useQuery(newsQueryOptions)

  return (
    data?.articles.map((art) => ({
      ...art,
      confidence: art.confidence ?? null,
    })) ?? []
  )
}

// Same query key as useNewsFeed, so React Query dedupes — this adds no extra fetch. Lets the
// news card tell "still loading" apart from "unavailable" instead of spinning forever.
export function useNewsFeedStatus() {
  const { isLoading, isError } = useQuery(newsQueryOptions)
  return { isLoading, isError }
}
