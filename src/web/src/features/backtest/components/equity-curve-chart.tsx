import { useEffect, useRef } from "react"
import { AreaSeries, ColorType, createChart, type IChartApi, type Time } from "lightweight-charts"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { EmptyState } from "@/components/shared/empty-state"
import { LineChart } from "lucide-react"
import { useTheme } from "@/hooks/use-theme"
import type { EquityPoint } from "../types"

interface EquityCurveChartProps {
  data: EquityPoint[]
}

export function EquityCurveChart({ data }: EquityCurveChartProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const chartRef = useRef<IChartApi | null>(null)
  const { theme } = useTheme()

  useEffect(() => {
    if (!containerRef.current || data.length === 0) return

    const isDark =
      theme === "dark" ||
      (theme === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches)
    const textColor = isDark ? "rgba(255, 255, 255, 0.9)" : "rgba(0, 0, 0, 0.9)"
    const gridColor = isDark ? "rgba(255, 255, 255, 0.06)" : "rgba(0, 0, 0, 0.06)"

    const handleResize = () => {
      chartRef.current?.applyOptions({ width: containerRef.current?.clientWidth })
    }

    const chart = createChart(containerRef.current, {
      layout: {
        background: { type: ColorType.Solid, color: "transparent" },
        textColor,
        fontFamily: "'Geist Mono', monospace",
      },
      grid: { vertLines: { color: gridColor }, horzLines: { color: gridColor } },
      rightPriceScale: { borderColor: gridColor },
      timeScale: { borderColor: gridColor, timeVisible: true },
      height: 280,
    })
    chartRef.current = chart

    const series = chart.addSeries(AreaSeries, {
      lineColor: "#22c55e",
      topColor: "rgba(34, 197, 94, 0.35)",
      bottomColor: "rgba(34, 197, 94, 0.02)",
      lineWidth: 2,
    })
    series.setData(
      data.map((point) => ({
        time: (new Date(point.timestamp).getTime() / 1000) as Time,
        value: Number(point.equity),
      })),
    )
    chart.timeScale().fitContent()

    window.addEventListener("resize", handleResize)
    return () => {
      window.removeEventListener("resize", handleResize)
      chart.remove()
    }
  }, [data, theme])

  return (
    <Card className="shadow-sm border-glass-border">
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-sm font-medium">
          <LineChart className="h-4 w-4 text-primary" />
          Equity Curve
        </CardTitle>
      </CardHeader>
      <CardContent className="px-1 pb-1">
        {data.length === 0 ? (
          <div className="px-3 pb-3">
            <EmptyState title="No equity data" description="Run a backtest to see the equity curve." />
          </div>
        ) : (
          <div ref={containerRef} className="h-[280px] w-full" data-testid="equity-curve" />
        )}
      </CardContent>
    </Card>
  )
}
