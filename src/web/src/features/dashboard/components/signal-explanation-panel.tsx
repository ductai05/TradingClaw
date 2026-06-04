import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { AlertTriangle, RefreshCw } from "lucide-react"
import type { SignalExplanation, TradingSignal } from "../signals-api"

interface SignalExplanationPanelProps {
  explanation?: SignalExplanation
  loading: boolean
  error?: unknown
  onOpenChange: (open: boolean) => void
  onRetry: () => void
  open: boolean
  signal?: TradingSignal
}

export function SignalExplanationPanel({
  explanation,
  loading,
  error,
  onOpenChange,
  onRetry,
  open,
  signal,
}: SignalExplanationPanelProps) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="space-y-4">
        <SheetHeader>
          <SheetTitle>Why this {signal?.direction ?? "signal"}?</SheetTitle>
        </SheetHeader>
        {loading ? (
          <p className="text-sm text-muted-foreground">Loading explanation...</p>
        ) : error ? (
          <div className="space-y-3 rounded-md border border-destructive/30 bg-destructive/10 p-3">
            <p className="flex items-center gap-2 text-sm">
              <AlertTriangle className="h-4 w-4" />
              Giải thích hiện không khả dụng. Vui lòng thử lại sau.
            </p>
            <Button size="sm" variant="outline" onClick={onRetry}>
              <RefreshCw className="mr-2 h-4 w-4" />
              Retry
            </Button>
          </div>
        ) : explanation ? (
          <div className="space-y-4">
            <p className="text-sm leading-6">{explanation.explanation}</p>
            <div className="space-y-2">
              {explanation.factors.map((factor) => (
                <div key={`${factor.rank}-${factor.feature_name}`} className="flex items-center justify-between rounded-md border p-2 text-xs">
                  <span>{factor.feature_name.replaceAll("_", " ")}</span>
                  <Badge variant="outline">#{factor.rank}</Badge>
                </div>
              ))}
            </div>
          </div>
        ) : null}
      </SheetContent>
    </Sheet>
  )
}
