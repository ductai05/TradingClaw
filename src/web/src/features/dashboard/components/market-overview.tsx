import { Newspaper, ExternalLink } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { useNewsFeed, useNewsFeedStatus } from "../hooks/use-news-feed"
import { cn } from "@/lib/utils"

interface MarketOverviewProps {
  className?: string
}

const sentimentBadgeClasses: Record<string, string> = {
  positive: "border-emerald-500/30 bg-emerald-500/10 text-emerald-500 hover:bg-emerald-500/20",
  negative: "border-rose-500/30 bg-rose-500/10 text-rose-500 hover:bg-rose-500/20",
  neutral: "border-muted-foreground/30 bg-muted/40 text-muted-foreground hover:bg-muted/50",
  unknown: "border-muted-foreground/30 bg-muted/40 text-muted-foreground hover:bg-muted/50",
}

/** Format date as HH:mm DD/MM/YYYY in UTC+0 */
function formatNewsDate(dateStr: string | null | undefined): string {
  if (!dateStr) return ""
  try {
    const d = new Date(dateStr)
    const hh = String(d.getUTCHours()).padStart(2, "0")
    const mm = String(d.getUTCMinutes()).padStart(2, "0")
    const dd = String(d.getUTCDate()).padStart(2, "0")
    const mo = String(d.getUTCMonth() + 1).padStart(2, "0")
    const yyyy = d.getUTCFullYear()
    return `${hh}:${mm} ${dd}/${mo}/${yyyy} UTC`
  } catch {
    return ""
  }
}

export function MarketOverview({ className }: MarketOverviewProps) {
  const articles = useNewsFeed()
  const { isLoading: newsLoading } = useNewsFeedStatus()

  return (
    <Card className={cn("h-full flex flex-col shadow-sm border-glass-border overflow-hidden bg-card/65 backdrop-blur-md", className)}>
      <CardHeader className="pb-2 border-b border-glass-border/30">
        <CardTitle className="flex items-center gap-2 text-sm font-semibold">
          <Newspaper className="h-4 w-4 text-primary" />
          Financial News
        </CardTitle>
      </CardHeader>
      <CardContent className="flex-1 p-0 overflow-auto max-h-[300px] custom-scrollbar-fixed">
        {articles.length === 0 ? (
          <div className="p-8 text-center text-xs text-muted-foreground">
            {newsLoading ? "Loading news articles..." : "Financial news is unavailable."}
          </div>
        ) : (
          <div className="divide-y divide-glass-border/30">
            {articles.map((article) => (
              <div key={article.id} className="p-3.5 hover:bg-muted/20 transition-colors flex flex-col gap-2">
                <div className="flex items-start justify-between gap-3">
                  <a
                    href={article.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs font-semibold text-foreground hover:text-primary transition-colors flex items-center gap-1 group leading-snug"
                  >
                    {article.title}
                    <ExternalLink className="h-3 w-3 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity" />
                  </a>
                  <Badge variant="outline" className={cn("text-[10px] uppercase font-bold shrink-0 py-0 px-1.5", sentimentBadgeClasses[article.sentiment])}>
                    {article.sentiment}
                  </Badge>
                </div>
                <p className="text-[11px] text-muted-foreground line-clamp-2 leading-relaxed">
                  {article.summary || article.snippet}
                </p>
                <div className="flex items-center justify-between text-[9px] text-muted-foreground/60 font-medium">
                  <span>{article.source}</span>
                  <span>{formatNewsDate(article.publishedAt)}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
export default MarketOverview
