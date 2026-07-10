import { Activity, BrainCircuit, RefreshCw } from "lucide-react"

import { ErrorState } from "@/components/shared/error-state"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { cn } from "@/lib/utils"
import { mlStateLabel, mlStateMessage, type MlModelAvailability, type MlUiState } from "../ml-api"
import { useMlStatus } from "../hooks/use-ml"

const stateClasses: Record<MlUiState, string> = {
  idle: "border-border bg-muted text-muted-foreground",
  loading: "border-border bg-muted text-muted-foreground",
  empty: "border-border bg-muted text-muted-foreground",
  success: "border-emerald-500/30 bg-emerald-500/10 text-emerald-500",
  unavailable: "border-border bg-muted text-muted-foreground",
  timeout: "border-amber-500/30 bg-amber-500/10 text-amber-500",
  invalid_request: "border-destructive/30 bg-destructive/10 text-destructive",
  model_error: "border-destructive/30 bg-destructive/10 text-destructive",
  upstream_error: "border-amber-500/30 bg-amber-500/10 text-amber-500",
  degraded: "border-amber-500/30 bg-amber-500/10 text-amber-500",
}

function ModelRow({ label, model }: { label: string; model: MlModelAvailability }) {
  return (
    <div className="flex items-start justify-between gap-3 rounded-md border border-border/70 bg-background/40 px-3 py-2">
      <div className="min-w-0">
        <p className="text-xs font-medium text-foreground">{label}</p>
        <p className="truncate text-[11px] text-muted-foreground">
          {model.modelName ? `${model.modelName}${model.modelVersion ? ` ${model.modelVersion}` : ""}` : "Model metadata unavailable"}
        </p>
      </div>
      <Badge variant="outline" className={cn("capitalize", stateClasses[model.uiState])}>
        {mlStateLabel(model.uiState)}
      </Badge>
    </div>
  )
}

export function MlGatewayStatusCard() {
  const status = useMlStatus()
  const data = status.data

  return (
    <Card className="h-full shadow-sm border-glass-border">
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center justify-between gap-3 text-sm font-medium">
          <span className="flex items-center gap-2">
            <BrainCircuit className="h-4 w-4 text-primary" aria-hidden="true" />
            ML Gateway
          </span>
          <Button
            aria-label="Refresh ML gateway status"
            className="h-8 w-8"
            disabled={status.isFetching}
            onClick={() => void status.refetch()}
            type="button"
            variant="ghost"
          >
            <RefreshCw className={cn("h-4 w-4", status.isFetching && "animate-spin")} aria-hidden="true" />
          </Button>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {status.isLoading ? (
          <div className="space-y-2">
            <Skeleton className="h-9 w-full" />
            <Skeleton className="h-9 w-full" />
            <Skeleton className="h-9 w-full" />
          </div>
        ) : status.isError ? (
          <div className="space-y-3">
            <ErrorState error={status.error} title="ML gateway status unavailable" onRetry={() => void status.refetch()} />
            <p className="text-[11px] text-muted-foreground">
              AI output is informational only and not trading advice.
            </p>
          </div>
        ) : data ? (
          <>
            <div className="flex items-start justify-between gap-3 rounded-lg border border-border bg-muted/25 p-3">
              <div className="min-w-0">
                <p className="text-xs font-medium">Backend-mediated ML only</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {mlStateMessage(data.uiState, data.message, "ML gateway status is unavailable.")}
                </p>
              </div>
              <Badge variant="outline" className={cn("capitalize", stateClasses[data.uiState])}>
                <Activity className="h-3 w-3" aria-hidden="true" />
                {mlStateLabel(data.uiState)}
              </Badge>
            </div>
            <div className="grid gap-2">
              <ModelRow label="Kronos forecast" model={data.kronos} />
              <ModelRow label="FinBERT sentiment" model={data.finbert} />
              <ModelRow label="Isolation Forest anomaly" model={data.isolationForest} />
            </div>
            <p className="text-[11px] text-muted-foreground">
              AI output is informational only and not trading advice.
            </p>
          </>
        ) : null}
      </CardContent>
    </Card>
  )
}
