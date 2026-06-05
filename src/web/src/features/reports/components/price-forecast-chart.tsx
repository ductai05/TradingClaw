import { useEffect, useRef } from "react"
import { createChart, ColorType, type IChartApi, LineSeries, type Time } from "lightweight-charts"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { EmptyState } from "@/components/shared/empty-state"
import { ErrorState } from "@/components/shared/error-state"
import { TrendingUp } from "lucide-react"
import { useTheme } from "@/hooks/use-theme"
import type { PriceForecast } from "../types"

interface PriceForecastChartProps {
  data: PriceForecast[]
  error?: unknown
  isLoading?: boolean
  isMock?: boolean
  onRetry?: () => void
  periodLabel?: string
}

export function PriceForecastChart({
  data,
  error,
  isLoading,
  onRetry,
  periodLabel,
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

    // Actual price line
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
        <CardTitle className="flex items-center gap-2 text-sm font-medium">
          <TrendingUp className="h-4 w-4 text-primary" />
          Price Forecast (Kronos)
        </CardTitle>
        {periodLabel && <p className="text-xs text-muted-foreground">{periodLabel}</p>}
      </CardHeader>
      <CardContent className="px-1 pb-1">
        {isLoading ? (
          <Skeleton className="mx-3 h-[300px] w-[calc(100%-1.5rem)]" />
        ) : error ? (
          <div className="px-3 pb-3">
            <ErrorState error={error} title="Forecast data unavailable" onRetry={onRetry} />
          </div>
        ) : data.length === 0 ? (
          <EmptyState
            icon={TrendingUp}
            title="No forecast candles available"
            description="No candle data was returned for the selected report period."
          />
        ) : (
          <div ref={chartContainerRef} className="w-full h-[300px]" />
        )}
      </CardContent>
    </Card>
  )
}
