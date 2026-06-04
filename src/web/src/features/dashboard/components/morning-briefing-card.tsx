import { useQuery } from "@tanstack/react-query"
import { Newspaper, RefreshCw } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { getLatestNewsSummary } from "../news-summary-api"

const sentimentClass = {
  positive: "border-emerald-500/30 bg-emerald-500/15 text-emerald-600",
  neutral: "border-slate-500/30 bg-slate-500/15 text-slate-600",
  negative: "border-rose-500/30 bg-rose-500/15 text-rose-600",
}

export function MorningBriefingCard() {
  const { data, error, isError, isLoading, refetch } = useQuery({
    queryKey: ["dashboard", "news-summary", "DAILY"],
    queryFn: () => getLatestNewsSummary("DAILY"),
    retry: false,
    staleTime: 60_000,
  })

  return (
    <Card className="xl:col-span-2">
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="flex items-center gap-2 text-sm font-medium">
          <Newspaper className="h-4 w-4 text-primary" />
          Morning Briefing
        </CardTitle>
        <Button size="icon" variant="ghost" onClick={() => void refetch()} aria-label="Refresh briefing">
          <RefreshCw className="h-4 w-4" />
        </Button>
      </CardHeader>
      <CardContent className="space-y-3">
        {isLoading ? (
          <p className="text-sm text-muted-foreground">Loading market briefing...</p>
        ) : isError ? (
          <p className="text-sm text-muted-foreground">
            {(error as Error).message || "News summary unavailable."}
          </p>
        ) : data?.items.length ? (
          data.items.map((item) => (
            <article key={`${item.rank}-${item.headline}`} className="space-y-2 rounded-md border p-3">
              <div className="flex items-start justify-between gap-3">
                <h3 className="text-sm font-medium leading-5">{item.headline}</h3>
                <Badge className={sentimentClass[item.sentiment_label]}>
                  {item.sentiment_label}
                </Badge>
              </div>
              <p className="text-xs leading-5 text-muted-foreground">{item.summary_text}</p>
              <p className="text-xs text-muted-foreground">
                Fact score {Number(item.fact_score).toFixed(2)}
              </p>
            </article>
          ))
        ) : (
          <p className="text-sm text-muted-foreground">No curated news items yet.</p>
        )}
      </CardContent>
    </Card>
  )
}
