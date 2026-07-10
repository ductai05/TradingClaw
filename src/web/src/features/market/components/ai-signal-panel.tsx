import { useState, type ReactNode } from "react"
import { ArrowLeftRight, Brain, GraduationCap, RefreshCw } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { mlStateLabel, mlStateMessage, type MlUiState } from "@/features/ml/ml-api"
import { cn } from "@/lib/utils"
import { useMlSignal } from "../hooks/use-signal"
import type { Timeframe } from "../types"
import { OrderPanel } from "./order-panel"
import { TutorPanel } from "./tutor-panel"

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

function formatPrice(value: number | null | undefined) {
  if (value === null || value === undefined) return "Unavailable"
  return `$${value.toLocaleString("en-US", { maximumFractionDigits: 2 })}`
}

function formatNumber(value: number | null | undefined, digits = 2) {
  if (value === null || value === undefined) return "Unavailable"
  return value.toFixed(digits)
}



function SignalResultCard({
  children,
  isStale,
  message,
  state,
  title,
}: {
  children?: ReactNode
  isStale?: boolean
  message?: string | null
  state: MlUiState
  title: string
}) {
  return (
    <div className="rounded-lg border border-border bg-background/35 p-3">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-medium">{title}</p>
          <p className="mt-1 text-xs text-muted-foreground">{message}</p>
        </div>
        <div className="flex flex-wrap justify-end gap-1.5">
          <Badge variant="outline" className={cn("capitalize", stateClasses[state])}>
            {mlStateLabel(state)}
          </Badge>
          {isStale ? <Badge variant="secondary">Stale</Badge> : null}
        </div>
      </div>
      {children ? <div className="mt-3 grid gap-2 text-xs">{children}</div> : null}
    </div>
  )
}

function SignalMetric({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-md bg-muted/30 px-2.5 py-2">
      <span className="text-muted-foreground">{label}</span>
      <span className="font-medium tabular-nums text-foreground">{value}</span>
    </div>
  )
}

export function AiSignalPanel({ symbol, timeframe }: { symbol: string; timeframe: Timeframe }) {
  const [activeTab, setActiveTab] = useState<"signal" | "order" | "tutor">("signal")
  const signal = useMlSignal(symbol, timeframe)
  const isSignalLoading =
    signal.candles.isLoading ||
    signal.forecast.isLoading ||
    signal.anomaly.isLoading ||
    signal.forecastHistory.isLoading ||
    signal.anomalyHistory.isLoading
  const forecast = signal.forecast.data
  const anomaly = signal.anomaly.data
  const latestForecast = forecast?.points.filter((point) => point.close !== null).at(-1)

  const forecastHistory = signal.forecastHistory.data
  const latestPersistedForecastItem = forecastHistory?.forecasts?.[0]
  const latestPersistedForecast = latestPersistedForecastItem?.forecastPoints?.filter((point) => point.close !== null).at(-1)

  const anomalyHistory = signal.anomalyHistory.data
  const latestPersistedAnomalyItem = anomalyHistory?.anomalies?.[0]

  const displayForecast = forecast?.uiState === "success" ? {
    isLive: true,
    state: forecast.uiState as MlUiState,
    message: forecast.message,
    close: latestForecast?.close,
    confidence: forecast.confidence,
    horizon: forecast.horizon,
    isStale: false
  } : latestPersistedForecastItem ? {
    isLive: false,
    state: "success" as MlUiState,
    message: "Using latest persisted historical result.",
    close: latestPersistedForecast?.close,
    confidence: null,
    horizon: latestPersistedForecastItem.horizon,
    isStale: latestPersistedForecastItem.isStale
  } : {
    isLive: true,
    state: (forecast?.uiState ?? (signal.forecast.isError ? "upstream_error" : "loading")) as MlUiState,
    message: forecast?.message ?? null,
    close: undefined,
    confidence: undefined,
    horizon: undefined,
    isStale: false
  }

  const displayAnomaly = anomaly?.uiState === "success" ? {
    isLive: true,
    state: anomaly.uiState as MlUiState,
    message: anomaly.message,
    isAnomaly: anomaly.isAnomaly,
    score: anomaly.anomalyScore,
    severity: anomaly.severity,
    isStale: false
  } : latestPersistedAnomalyItem ? {
    isLive: false,
    state: "success" as MlUiState,
    message: "Using latest persisted historical result.",
    isAnomaly: latestPersistedAnomalyItem.isAnomaly,
    score: latestPersistedAnomalyItem.anomalyScore,
    severity: latestPersistedAnomalyItem.severity,
    isStale: latestPersistedAnomalyItem.isStale
  } : {
    isLive: true,
    state: (anomaly?.uiState ?? (signal.anomaly.isError ? "upstream_error" : "loading")) as MlUiState,
    message: anomaly?.message ?? null,
    isAnomaly: undefined,
    score: undefined,
    severity: undefined,
    isStale: false
  }

  const handleSignalRefresh = () => {
    void signal.candles.refetch()
    void signal.forecast.refetch()
    void signal.anomaly.refetch()
    void signal.forecastHistory.refetch()
    void signal.anomalyHistory.refetch()
  }

  return (
    <div className="flex h-full flex-col overflow-hidden rounded-lg border border-border bg-card/60 backdrop-blur">
      <div className="flex border-b border-border bg-muted/30">
        <button
          className={cn(
            "flex-1 py-3 text-xs font-medium flex items-center justify-center gap-1.5 border-b-2 transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-0",
            activeTab === "signal" ? "border-primary text-primary bg-primary/5" : "border-transparent text-muted-foreground hover:text-foreground",
          )}
          onClick={() => setActiveTab("signal")}
          type="button"
        >
          <Brain className="h-3.5 w-3.5" />
          Signal
        </button>
        <button
          className={cn(
            "flex-1 py-3 text-xs font-medium flex items-center justify-center gap-1.5 border-b-2 transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-0",
            activeTab === "order" ? "border-primary text-primary bg-primary/5" : "border-transparent text-muted-foreground hover:text-foreground",
          )}
          onClick={() => setActiveTab("order")}
          type="button"
        >
          <ArrowLeftRight className="h-3.5 w-3.5" />
          Order
        </button>
        <button
          className={cn(
            "flex-1 py-3 text-xs font-medium flex items-center justify-center gap-1.5 border-b-2 transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-0",
            activeTab === "tutor" ? "border-primary text-primary bg-primary/5" : "border-transparent text-muted-foreground hover:text-foreground",
          )}
          onClick={() => setActiveTab("tutor")}
          type="button"
        >
          <GraduationCap className="h-3.5 w-3.5" />
          Tutor
        </button>
      </div>

      <div className="flex-1 overflow-hidden">
        {activeTab === "signal" && (
          <div className="space-y-3 p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <Brain className="h-5 w-5 text-primary" />
                  <h3 className="text-sm font-semibold">ML Signal</h3>
                </div>
                <p className="mt-1 text-xs text-muted-foreground">
                  AI output is informational only and not trading advice.
                </p>
              </div>
              <Button
                aria-label="Refresh ML signal"
                className="h-8 w-8 shrink-0"
                disabled={isSignalLoading}
                onClick={handleSignalRefresh}
                type="button"
                variant="ghost"
              >
                <RefreshCw className={cn("h-4 w-4", isSignalLoading && "animate-spin")} aria-hidden="true" />
              </Button>
            </div>

            {isSignalLoading && !forecastHistory && !anomalyHistory ? (
              <div className="space-y-2">
                <Skeleton className="h-24 w-full" />
                <Skeleton className="h-24 w-full" />
              </div>
            ) : (
              <>
                <SignalResultCard
                  message={
                    displayForecast.isLive && (!signal.candles.isSuccess || !signal.hasSafeMarketWindow)
                      ? "No safe candle window is available for Live Kronos requests."
                      : displayForecast.state === "success" && !displayForecast.message
                        ? (displayForecast.isLive ? "Live Kronos forecast generated successfully." : "Using latest persisted historical result.")
                        : mlStateMessage(
                            displayForecast.state,
                            displayForecast.message,
                            "Kronos forecast is unavailable from the ML gateway.",
                          )
                  }
                  state={displayForecast.isLive && (!signal.candles.isSuccess || !signal.hasSafeMarketWindow) ? "unavailable" : displayForecast.state}
                  title={displayForecast.isLive ? "Live Kronos gateway check" : "Persisted Kronos history"}
                  isStale={displayForecast.isStale}
                >
                  {displayForecast.state === "success" ? (
                    <>
                      <SignalMetric label="Latest forecast close" value={formatPrice(displayForecast.close)} />
                      {displayForecast.confidence !== null && displayForecast.confidence !== undefined ? (
                        <SignalMetric label="Confidence" value={formatNumber(displayForecast.confidence)} />
                      ) : null}
                      <SignalMetric label="Horizon" value={`${displayForecast.horizon} candles`} />
                    </>
                  ) : null}
                </SignalResultCard>

                <SignalResultCard
                  message={
                    displayAnomaly.isLive && (!signal.candles.isSuccess || !signal.hasSafeMarketWindow)
                      ? "No safe candle window is available for Live Isolation Forest requests."
                      : displayAnomaly.state === "success" && !displayAnomaly.message
                        ? (displayAnomaly.isLive ? "Live Isolation Forest anomaly result generated successfully." : "Using latest persisted historical result.")
                        : mlStateMessage(
                            displayAnomaly.state,
                            displayAnomaly.message,
                            "Isolation Forest anomaly result is unavailable from the ML gateway.",
                          )
                  }
                  state={displayAnomaly.isLive && (!signal.candles.isSuccess || !signal.hasSafeMarketWindow) ? "unavailable" : displayAnomaly.state}
                  title={displayAnomaly.isLive ? "Live Isolation gateway check" : "Persisted Isolation history"}
                  isStale={displayAnomaly.isStale}
                >
                  {displayAnomaly.state === "success" ? (
                    <>
                      <SignalMetric label="Anomaly" value={displayAnomaly.isAnomaly ? "Detected" : "Not detected"} />
                      <SignalMetric label="Score" value={formatNumber(displayAnomaly.score, 4)} />
                      <SignalMetric label="Severity" value={displayAnomaly.severity ?? "Unknown"} />
                    </>
                  ) : null}
                </SignalResultCard>
              </>
            )}
          </div>
        )}

        {activeTab === "order" && <OrderPanel symbol={symbol} />}

        {activeTab === "tutor" && <TutorPanel symbol={symbol} />}
      </div>
    </div>
  )
}
