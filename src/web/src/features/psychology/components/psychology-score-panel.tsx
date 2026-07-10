import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { TableSkeleton } from "@/components/shared/skeletons"
import { ErrorState } from "@/components/shared/error-state"
import { cn } from "@/lib/utils"
import { usePsychologyScore } from "../use-psychology"

const FLAG_LABEL: Record<string, string> = {
  fomo: "FOMO",
  revenge: "Revenge",
  behavioral: "Behavioral",
}

function scoreTone(score: number) {
  if (score >= 80) return "text-emerald-400"
  if (score >= 55) return "text-amber-300"
  return "text-rose-400"
}

export function PsychologyScorePanel() {
  const { data, isLoading, isError, error, refetch } = usePsychologyScore()

  return (
    <Card>
      <CardHeader>
        <CardTitle>Psychology Score</CardTitle>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <TableSkeleton rows={2} />
        ) : isError ? (
          <ErrorState error={error} onRetry={() => void refetch()} />
        ) : (
          <div className="grid gap-3">
            <div className="flex items-baseline gap-2">
              <span
                data-testid="psychology-score-value"
                className={cn("text-4xl font-bold tabular-nums", scoreTone(data?.score ?? 0))}
              >
                {data?.score ?? 0}
              </span>
              <span className="text-sm text-muted-foreground">/ 100</span>
            </div>

            {data?.state === "empty" ? (
              <p className="text-xs text-muted-foreground">
                No trading history yet — this is a neutral starting score.
              </p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {Object.entries(data?.flags ?? {}).length ? (
                  Object.entries(data?.flags ?? {}).map(([flag, count]) => (
                    <Badge key={flag} variant="outline" className="border-amber-500/30 text-amber-300">
                      {FLAG_LABEL[flag] ?? flag}: {count}
                    </Badge>
                  ))
                ) : (
                  <span className="text-xs text-muted-foreground">No behavioral flags — clean history.</span>
                )}
              </div>
            )}

            <p className="text-[11px] text-muted-foreground">
              A behavioral wellness indicator, not trading advice.
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
