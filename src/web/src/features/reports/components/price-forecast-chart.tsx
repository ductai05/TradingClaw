import { useEffect, useRef } from "react"
import { createChart, ColorType, type IChartApi, LineSeries, type Time } from "lightweight-charts"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { EmptyState } from "@/components/shared/empty-state"
import { ErrorState } from "@/components/shared/error-state"
import { TrendingUp } from "lucide-react"
import { useTheme } from "@/hooks/use-theme"
import { mlStateLabel } from "@/features/ml/ml-api"
import type { PriceForecast, ReportPanelStatus } from "../types"

interface PriceForecastChartProps {
  data: PriceForecast[]
  error?: unknown
  isLoading?: boolean
  isMock?: boolean
  onRetry?: () => void
  periodLabel?: string
  status?: ReportPanelStatus
}

export function PriceForecastChart({
  data,
  error,
  isLoading,
  isMock,
  onRetry,
  periodLabel,
  status,
}: PriceForecastChartProps) {
  const chartContainerRef = useRef<HTMLDivElement>(null)
  const chartRef = useRef<IChartApi | null>(null)
  const { theme } = useTheme()

  useEffect(() => {
    if (!chartContainerRef.current || isLoading || error || data.length === 0) return

    const handleResize = () => {
      chartRef.current?.applyOptions({ width: chartContainerRef.current?.clientWidth })
    }

    const isDark = theme === "dark" || (theme === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches)
    const textColor = isDark ? "rgba(255, 255, 255, 0.9)" : "rgba(0, 0, 0, 0.9)"
    const gridColor = isDark ? "rgba(255, 255, 255, 0.06)" : "rgba(0, 0, 0, 0.06)"

    const chart = createChart(chartContainerRef.current, {
      layout: {
        background: { type: ColorType.Solid, color: "transparent" },
        textColor,
        fontFamily: "'Geist Mono', monospace",
      },
      grid: {
        vertLines: { color: gridColor },
        horzLines: { color: gridColor },
      },
      rightPriceScale: { borderColor: gridColor },
      timeScale: { borderColor: gridColor, timeVisible: true },
    })
    chartRef.current = chart

    // Forecast points carry no realized (ground-truth) price, encoded as price === 0.
    const forecastPoints = data.filter(d => d.price === 0)

    // Kronos uncertainty band (upper/lower) — only meaningful over the forecast window.
    const bandColor = isDark ? "rgba(139, 92, 246, 0.35)" : "rgba(139, 92, 246, 0.30)"
    if (forecastPoints.some(d => d.upperBand !== d.lowerBand)) {
      const upperSeries = chart.addSeries(LineSeries, {
        color: bandColor, lineWidth: 1, lineStyle: 1,
        lastValueVisible: false, priceLineVisible: false, crosshairMarkerVisible: false,
      })
      upperSeries.setData(forecastPoints.map(d => ({ time: d.time as Time, value: d.upperBand })))
      const lowerSeries = chart.addSeries(LineSeries, {
        color: bandColor, lineWidth: 1, lineStyle: 1,
        lastValueVisible: false, priceLineVisible: false, crosshairMarkerVisible: false,
      })
      lowerSeries.setData(forecastPoints.map(d => ({ time: d.time as Time, value: d.lowerBand })))
    }

    // Actual (ground-truth) price line
    const actualSeries = chart.addSeries(LineSeries, { color: "#3b82f6", lineWidth: 2 })
    actualSeries.setData(data.filter(d => d.price > 0).map(d => ({ time: d.time as Time, value: d.price })))

    // Predicted price line
    const predictedSeries = chart.addSeries(LineSeries, { color: "#8b5cf6", lineWidth: 2, lineStyle: 2 })
    predictedSeries.setData(data.map(d => ({ time: d.time as Time, value: d.predictedPrice })))

    chart.timeScale().fitContent()

    window.addEventListener("resize", handleResize)
    return () => {
      window.removeEventListener("resize", handleResize)
      chart.remove()
    }
  }, [data, error, isLoading, theme])

  return (
    <Card className="shadow-sm border-glass-border">
      <CardHeader className="pb-2">
        <div className="flex items-start justify-between gap-3">
          <div>
            <CardTitle className="flex items-center gap-2 text-sm font-medium">
              <TrendingUp className="h-4 w-4 text-primary" />
              Price Forecast (Kronos)
            </CardTitle>
            {periodLabel && <p className="text-xs text-muted-foreground">{periodLabel}</p>}
          </div>
          <div className="flex flex-wrap justify-end gap-1.5">
            {status ? <Badge variant="outline">{mlStateLabel(status.state)}</Badge> : null}
            {status?.isStale ? <Badge variant="secondary">Stale</Badge> : null}
            {isMock || status?.isMock ? <Badge variant="outline">Demo fallback</Badge> : null}
          </div>
        </div>
      </CardHeader>
      <CardContent className="px-1 pb-1">
        {isLoading ? (
          <Skeleton className="mx-3 h-[300px] w-[calc(100%-1.5rem)]" />
        ) : error ? (
          <div className="px-3 pb-3">
            <ErrorState error={error} title="Forecast data unavailable" onRetry={onRetry} />
          </div>
        ) : data.length === 0 ? (
          <div className="space-y-2 px-3 pb-3">
            <EmptyState
              icon={TrendingUp}
              title={
                status && status.state !== "success" && status.state !== "empty"
                  ? "Kronos forecast unavailable"
                  : "No forecast points available"
              }
              description={
                status?.message ??
                "No backend forecast points were returned for the selected report period."
              }
            />
            <p className="text-[11px] text-muted-foreground">
              AI output is informational only and not trading advice.
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 px-3 text-[11px] text-muted-foreground">
              <span className="inline-flex items-center gap-1.5"><span className="h-0.5 w-4 rounded bg-[#3b82f6]" />Actual</span>
              <span className="inline-flex items-center gap-1.5"><span className="h-0.5 w-4 rounded border-t border-dashed border-[#8b5cf6]" />Predicted (Kronos)</span>
              <span className="inline-flex items-center gap-1.5"><span className="h-0.5 w-4 rounded bg-[#8b5cf6]/40" />Forecast range</span>
            </div>
            <div ref={chartContainerRef} className="w-full h-[300px]" />
            {status?.generatedAt || status?.expiresAt ? (
              <p className="px-3 text-[11px] text-muted-foreground">
                {status?.generatedAt ? `Generated ${new Date(status.generatedAt).toLocaleString()}` : null}
                {status?.generatedAt && status?.expiresAt ? " | " : null}
                {status?.expiresAt ? `Expires ${new Date(status.expiresAt).toLocaleString()}` : null}
              </p>
            ) : null}
            <p className="px-3 pb-2 text-[11px] text-muted-foreground">
              AI output is informational only and not trading advice.
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
