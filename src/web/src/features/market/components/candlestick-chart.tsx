import { useEffect, useRef } from 'react'
import {
  createChart,
  ColorType,
  CandlestickSeries,
  HistogramSeries,
  type IChartApi,
} from 'lightweight-charts'
import { useCandles } from '../hooks/use-candles'
import { LoadingSpinner } from '@/components/shared/loading-spinner'

interface CandlestickChartProps {
  symbol: string
}

export function CandlestickChart({ symbol }: CandlestickChartProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const chartRef = useRef<IChartApi | null>(null)
  const { data: candles, isLoading } = useCandles(symbol)

  // Create chart once on mount
  useEffect(() => {
    if (!containerRef.current) return

    const chart = createChart(containerRef.current, {
      layout: {
        background: { type: ColorType.Solid, color: 'transparent' },
        textColor: '#9ca3af',
      },
      grid: {
        vertLines: { color: '#1f2937' },
        horzLines: { color: '#1f2937' },
      },
      crosshair: { mode: 1 },
      rightPriceScale: { borderColor: '#374151' },
      timeScale: { borderColor: '#374151', timeVisible: true },
      width: containerRef.current.clientWidth,
      height: 340,
    })

    chartRef.current = chart

    const resizeObserver = new ResizeObserver(() => {
      if (containerRef.current && chartRef.current) {
        chartRef.current.applyOptions({ width: containerRef.current.clientWidth })
      }
    })
    resizeObserver.observe(containerRef.current)

    return () => {
      resizeObserver.disconnect()
      chart.remove()
      chartRef.current = null
    }
  }, [])

  // Set data when candles arrive
  useEffect(() => {
    if (!chartRef.current || !candles) return

    const candleSeries = chartRef.current.addSeries(CandlestickSeries, {
      upColor: '#22c55e',
      downColor: '#ef4444',
      borderVisible: false,
      wickUpColor: '#22c55e',
      wickDownColor: '#ef4444',
    })

    const volumeSeries = chartRef.current.addSeries(HistogramSeries, {
      color: '#374151',
      priceFormat: { type: 'volume' },
      priceScaleId: 'volume',
    })

    chartRef.current.priceScale('volume').applyOptions({
      scaleMargins: { top: 0.8, bottom: 0 },
    })

    candleSeries.setData(
      candles.map((c) => ({
        time: c.time as Parameters<typeof candleSeries.setData>[0][0]['time'],
        open: c.open,
        high: c.high,
        low: c.low,
        close: c.close,
      }))
    )

    volumeSeries.setData(
      candles.map((c) => ({
        time: c.time as Parameters<typeof volumeSeries.setData>[0][0]['time'],
        value: c.volume,
        color: c.close >= c.open ? '#22c55e33' : '#ef444433',
      }))
    )

    chartRef.current.timeScale().fitContent()
  }, [candles])

  return (
    <div className="relative w-full">
      {isLoading && (
        <div className="absolute inset-0 flex items-center justify-center bg-background/60 rounded-lg z-10">
          <LoadingSpinner />
        </div>
      )}
      <div ref={containerRef} className="w-full rounded-lg overflow-hidden" />
    </div>
  )
}
