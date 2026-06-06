import { Newspaper, Clock, ExternalLink } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { cn } from "@/lib/utils"

interface NewsItem {
  id: string
  title: string
  source: string
  timeAgo: string
  sentiment: "bullish" | "bearish" | "neutral"
  sentimentScore: number
}

const newsData: NewsItem[] = [
  {
    id: "news-1",
    title: "Fed signals potential rate cuts as inflation index cools down to 2.2% annually.",
    source: "Bloomberg",
    timeAgo: "15 mins ago",
    sentiment: "bullish",
    sentimentScore: 84,
  },
  {
    id: "news-2",
    title: "Ethereum layer-2 transactions spike 40% after blobs upgrade reduces fees.",
    source: "Reuters",
    timeAgo: "45 mins ago",
    sentiment: "bullish",
    sentimentScore: 78,
  },
  {
    id: "news-3",
    title: "European regulators launch compliance probe into stablecoin asset backings.",
    source: "CoinDesk",
    timeAgo: "2 hours ago",
    sentiment: "bearish",
    sentimentScore: 68,
  },
  {
    id: "news-4",
    title: "Consolidation observed in Bitcoin spot ETFs ahead of FOMC policy meeting.",
    source: "Financial Times",
    timeAgo: "3 hours ago",
    sentiment: "neutral",
    sentimentScore: 52,
  },
  {
    id: "news-5",
    title: "Major Latin American exchanges partner with Binance for fiat gateway channels.",
    source: "CoinTelegraph",
    timeAgo: "5 hours ago",
    sentiment: "bullish",
    sentimentScore: 81,
  },
]

const sentimentStyles: Record<NewsItem["sentiment"], string> = {
  bullish: "text-emerald-400 border-emerald-500/30 bg-emerald-500/10",
  bearish: "text-rose-400 border-rose-500/30 bg-rose-500/10",
  neutral: "text-slate-400 border-slate-500/30 bg-slate-500/10",
}

interface MarketOverviewProps {
  className?: string
}

export function MarketOverview({ className }: MarketOverviewProps) {
  return (
    <Card className={cn("h-full flex flex-col shadow-sm border-glass-border overflow-hidden", className)}>
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-sm font-medium">
          <Newspaper className="h-4 w-4 text-primary" />
          Market Overview & Financial News
        </CardTitle>
      </CardHeader>
      <CardContent className="flex-1 overflow-y-auto p-4 space-y-3.5">
        {newsData.map((item) => (
          <div
            key={item.id}
            className="flex flex-col gap-2 rounded-lg border border-glass-border/40 bg-background/20 p-3 hover:bg-muted/30 transition-colors"
          >
            <div className="flex items-start justify-between gap-3">
              <h4 className="text-xs font-semibold leading-relaxed text-foreground hover:text-primary transition-colors cursor-pointer flex items-start gap-1">
                {item.title}
                <ExternalLink className="h-3 w-3 mt-0.5 opacity-40 shrink-0" />
              </h4>
              <Badge
                variant="outline"
                className={cn("shrink-0 text-[9px] font-bold tracking-wider px-1.5 py-0.5 uppercase", sentimentStyles[item.sentiment])}
              >
                FinBERT: {item.sentiment} ({item.sentimentScore}%)
              </Badge>
            </div>
            <div className="flex items-center gap-3 text-[10px] text-muted-foreground">
              <span className="font-medium bg-muted px-1.5 py-0.5 rounded border border-border/60">
                {item.source}
              </span>
              <span className="flex items-center gap-1">
                <Clock className="h-3 w-3" />
                {item.timeAgo}
              </span>
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  )
}
