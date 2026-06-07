import { Newspaper } from "lucide-react"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { cn } from "@/lib/utils"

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
      <CardContent className="flex-1 p-4 flex items-center justify-center">
        <div className="w-full flex items-start gap-3 rounded-lg border border-dashed border-border bg-muted/30 p-4 text-sm text-muted-foreground justify-center text-center">
          News is unavailable because no sanitized backend news source exists.
        </div>
      </CardContent>
    </Card>
  )
}
