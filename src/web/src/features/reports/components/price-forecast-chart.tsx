import { useEffect, useRef } from "react"
import { createChart, ColorType, type IChartApi, LineSeries, type Time } from "lightweight-charts"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { TrendingUp } from "lucide-react"
import { MOCK_FORECAST } from "../reports-mock-data"
import { useTheme } from "@/hooks/use-theme"

export function PriceForecastChart() {
  const chartContainerRef = useRef<HTMLDivElement>(null)
  const chartRef = useRef<IChartApi | null>(null)
  const { theme } = useTheme()

  useEffect(() => {
    if (!chartContainerRef.current) return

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
    actualSeries.setData(MOCK_FORECAST.filter(d => d.price > 0).map(d => ({ time: d.time as Time, value: d.price })))

    // Predicted price line
    const predictedSeries = chart.addSeries(LineSeries, { color: "#8b5cf6", lineWidth: 2, lineStyle: 2 })
    predictedSeries.setData(MOCK_FORECAST.map(d => ({ time: d.time as Time, value: d.predictedPrice })))

    chart.timeScale().fitContent()

    window.addEventListener("resize", handleResize)
    return () => {
      window.removeEventListener("resize", handleResize)
      chart.remove()
    }
  }, [theme])

  return (
    <Card className="shadow-sm border-glass-border">
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-sm font-medium">
          <TrendingUp className="h-4 w-4 text-primary" />
          Price Forecast (Kronos)
        </CardTitle>
      </CardHeader>
      <CardContent className="px-1 pb-1">
        <div ref={chartContainerRef} className="w-full h-[300px]" />
      </CardContent>
    </Card>
  )
}
