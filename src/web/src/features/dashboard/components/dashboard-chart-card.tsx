import { useEffect, useRef } from "react"
import { Link } from "react-router-dom"
import { createChart, ColorType, type IChartApi, CandlestickSeries, HistogramSeries, type Time } from "lightweight-charts"
import { ArrowRight, BarChart2 } from "lucide-react"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { DASHBOARD_MOCK_CANDLES } from "../dashboard-mock-candles"
import { useTheme } from "@/hooks/use-theme"
import { cn } from "@/lib/utils"

interface DashboardChartCardProps {
  className?: string
}

export function DashboardChartCard({ className }: DashboardChartCardProps) {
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
    const upColor = "#10b981" // emerald-500
    const downColor = "#f43f5e" // rose-500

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
      crosshair: {
        mode: 1, // Normal
      },
      rightPriceScale: {
        borderColor: gridColor,
        autoScale: true,
      },
      timeScale: {
        borderColor: gridColor,
        timeVisible: true,
        secondsVisible: false,
      },
      handleScroll: {
        mouseWheel: true,
        pressedMouseMove: true,
      },
      handleScale: {
        axisPressedMouseMove: true,
        mouseWheel: true,
        pinch: true,
      },
    })
    chartRef.current = chart

    const candlestickSeries = chart.addSeries(CandlestickSeries, {
      upColor,
      downColor,
      borderVisible: false,
      wickUpColor: upColor,
      wickDownColor: downColor,
    })

    candlestickSeries.setData(DASHBOARD_MOCK_CANDLES.map((candle) => ({
      ...candle,
      time: candle.time as Time,
    })))

    const volumeSeries = chart.addSeries(HistogramSeries, {
      color: "#26a69a",
      priceFormat: { type: "volume" },
      priceScaleId: "", // Set as an overlay
    })

    chart.priceScale("").applyOptions({
      scaleMargins: {
        top: 0.8, // highest point of the series will be at 80% of the chart height
        bottom: 0,
      },
    })

    const volumeData = DASHBOARD_MOCK_CANDLES.map((c) => ({
      time: c.time as Time,
      value: c.volume,
      color: c.close >= c.open ? "rgba(16, 185, 129, 0.3)" : "rgba(244, 63, 94, 0.3)",
    }))
    volumeSeries.setData(volumeData)

    chart.timeScale().fitContent()

    window.addEventListener("resize", handleResize)

    return () => {
      window.removeEventListener("resize", handleResize)
      chart.remove()
    }
  }, [theme])

  return (
    <Card className={cn("h-full flex flex-col shadow-sm border-glass-border", className)}>
      <CardHeader className="pb-2 flex flex-row items-center justify-between">
        <CardTitle className="flex items-center gap-2 text-sm font-medium">
          <BarChart2 className="h-4 w-4 text-primary" />
          BTCUSDT Market Trend
        </CardTitle>
        <Link 
          to="/market/BTCUSDT"
          className="text-xs text-muted-foreground hover:text-primary transition-colors flex items-center gap-1"
        >
          View in Market
          <ArrowRight className="h-3 w-3" />
        </Link>
      </CardHeader>
      <CardContent className="flex-1 min-h-[250px] p-0 px-1 pb-1">
        <div ref={chartContainerRef} className="w-full h-full min-h-[250px]" />
      </CardContent>
    </Card>
  )
}
