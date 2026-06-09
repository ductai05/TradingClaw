import { useState, type ReactNode } from "react"
import { AlertTriangle, ArrowLeftRight, Brain, GraduationCap, RefreshCw } from "lucide-react"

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

function formatDate(value: string | null | undefined) {
  if (!value) return "Unavailable"
  const parsed = new Date(value)
  if (Number.isNaN(parsed.getTime())) return "Unavailable"
  return parsed.toLocaleString()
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
  const forecastHistory = signal.forecastHistory.data
  const anomalyHistory = signal.anomalyHistory.data
  const latestForecastHistory = forecastHistory?.forecasts[0]
  const latestAnomalyHistory = anomalyHistory?.anomalies[0]
  const latestForecast = forecast?.points.filter((point) => point.close !== null).at(-1)
  const latestPersistedForecast = latestForecastHistory?.forecastPoints
    .filter((point) => point.close !== null)
    .at(-1)

  const forecastState: MlUiState = forecast?.uiState ?? (signal.forecast.isError ? "upstream_error" : "loading")
  const anomalyState: MlUiState = anomaly?.uiState ?? (signal.anomaly.isError ? "upstream_error" : "loading")
  const forecastHistoryState: MlUiState =
    forecastHistory?.uiState ?? (signal.forecastHistory.isError ? "upstream_error" : "loading")
  const anomalyHistoryState: MlUiState =
    anomalyHistory?.uiState ?? (signal.anomalyHistory.isError ? "upstream_error" : "loading")
  const forecastHistoryMessage =
    forecastHistory?.message ??
    (latestForecastHistory
      ? "Latest persisted Kronos forecast history for this market."
      : "No persisted Kronos forecast history is available for this market.")
  const anomalyHistoryMessage =
    anomalyHistory?.message ??
    (latestAnomalyHistory
      ? "Latest persisted Isolation Forest anomaly history for this market."
      : "No persisted Isolation Forest anomaly history is available for this market.")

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

            {signal.candles.isLoading ? (
              <div className="space-y-2">
                <Skeleton className="h-24 w-full" />
                <Skeleton className="h-24 w-full" />
              </div>
            ) : (
              <>
                {signal.candles.isError ? (
                  <SignalResultCard
                    message="Market candles are required before the backend ML gateway can be called."
                    state="unavailable"
                    title="Market data unavailable"
                  />
                ) : !signal.hasSafeMarketWindow ? (
                  <SignalResultCard
                    message="No safe candle window is available for Kronos or Isolation Forest requests."
                    state="unavailable"
                    title="ML input unavailable"
                  />
                ) : (
                  <>
                    <SignalResultCard
                      message={mlStateMessage(
                        forecastState,
                        forecast?.message,
                        "Kronos forecast is unavailable from the ML gateway.",
                      )}
                      state={forecastState}
                      title="Live Kronos gateway check"
                    >
                      {forecast?.uiState === "success" ? (
                        <>
                          <SignalMetric label="Latest forecast close" value={formatPrice(latestForecast?.close)} />
                          <SignalMetric label="Confidence" value={formatNumber(forecast.confidence)} />
                          <SignalMetric label="Horizon" value={`${forecast.horizon} candles`} />
                        </>
                      ) : null}
                    </SignalResultCard>

                    <SignalResultCard
                      message={mlStateMessage(
                        anomalyState,
                        anomaly?.message,
                        "Isolation Forest anomaly result is unavailable from the ML gateway.",
                      )}
                      state={anomalyState}
                      title="Live Isolation gateway check"
                    >
                      {anomaly?.uiState === "success" ? (
                        <>
                          <SignalMetric label="Anomaly" value={anomaly.isAnomaly ? "Detected" : "Not detected"} />
                          <SignalMetric label="Score" value={formatNumber(anomaly.anomalyScore, 4)} />
                          <SignalMetric label="Severity" value={anomaly.severity ?? "Unknown"} />
                        </>
                      ) : null}
                    </SignalResultCard>
                  </>
                )}

                <SignalResultCard
                  isStale={latestForecastHistory?.isStale}
                  message={forecastHistoryMessage}
                  state={forecastHistoryState}
                  title="Persisted Kronos history"
                >
                  {forecastHistoryState === "success" && latestForecastHistory ? (
                    <>
                      <SignalMetric label="Latest forecast close" value={formatPrice(latestPersistedForecast?.close)} />
                      <SignalMetric label="Generated" value={formatDate(latestForecastHistory.generatedAt)} />
                      <SignalMetric label="Expires" value={formatDate(latestForecastHistory.expiresAt)} />
                    </>
                  ) : null}
                </SignalResultCard>

                <SignalResultCard
                  isStale={latestAnomalyHistory?.isStale}
                  message={anomalyHistoryMessage}
                  state={anomalyHistoryState}
                  title="Persisted Isolation history"
                >
                  {anomalyHistoryState === "success" && latestAnomalyHistory ? (
                    <>
                      <SignalMetric label="Anomaly" value={latestAnomalyHistory.isAnomaly ? "Detected" : "Not detected"} />
                      <SignalMetric label="Score" value={formatNumber(latestAnomalyHistory.anomalyScore, 4)} />
                      <SignalMetric label="Generated" value={formatDate(latestAnomalyHistory.generatedAt)} />
                    </>
                  ) : null}
                </SignalResultCard>
              </>
            )}

            <div className="flex items-start gap-2 rounded-lg border border-border bg-muted/20 p-3 text-xs text-muted-foreground">
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <p>This panel does not place orders and does not convert model output into advice.</p>
            </div>
          </div>
        )}

        {activeTab === "order" && <OrderPanel symbol={symbol} />}

        {activeTab === "tutor" && <TutorPanel symbol={symbol} />}
      </div>
    </div>
  )
}
