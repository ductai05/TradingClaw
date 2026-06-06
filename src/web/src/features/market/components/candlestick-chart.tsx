import { useEffect, useRef } from 'react'
import {
  CandlestickSeries,
  ColorType,
  createChart,
  HistogramSeries,
  type IChartApi,
  type ISeriesApi,
  type Time,
} from 'lightweight-charts'
import { ErrorState } from '@/components/shared/error-state'
import { LoadingSpinner } from '@/components/shared/loading-spinner'
import { useCandles } from '../hooks/use-candles'

interface CandlestickChartProps {
  onStreamRetry?: () => void
  symbol: string
  streamStatus?: string
  timeframe?: string
}

export function CandlestickChart({
  onStreamRetry,
  streamStatus = 'idle',
  symbol,
  timeframe = '1h',
}: CandlestickChartProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const chartRef = useRef<IChartApi | null>(null)
  const candleSeriesRef = useRef<ISeriesApi<'Candlestick'> | null>(null)
  const volumeSeriesRef = useRef<ISeriesApi<'Histogram'> | null>(null)
  const isInitialLoadRef = useRef(true)
  const { data: candles, error, isError, isLoading, refetch } = useCandles(symbol, 'binance', timeframe)

  // Reset initial-load flag when symbol or timeframe changes
  useEffect(() => {
    isInitialLoadRef.current = true
  }, [symbol, timeframe])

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
      rightPriceScale: {
        borderColor: '#374151',
        // Keep candles occupying ~70% of the chart height.
        // Without this, dragging into empty space causes auto-scale to
        // compress candles into a flat line (the "squished" bug).
        scaleMargins: { top: 0.1, bottom: 0.2 },
      },
      timeScale: {
        borderColor: '#374151',
        timeVisible: true,
        // Leave a small gap on the right so the last candle isn't glued to the edge
        rightOffset: 5,
        // Prevent zooming out so far that candles become invisible dots
        minBarSpacing: 2,
        // Prevent dragging into the infinite-empty-past
        fixLeftEdge: true,
      },
      width: containerRef.current.clientWidth,
      height: 340,
    })

    candleSeriesRef.current = chart.addSeries(CandlestickSeries, {
      upColor: '#22c55e',
      downColor: '#ef4444',
      borderVisible: false,
      wickUpColor: '#22c55e',
      wickDownColor: '#ef4444',
    })

    // Place volume on a separate, overlay price scale so it never
    // interferes with the main candle price axis.
    volumeSeriesRef.current = chart.addSeries(HistogramSeries, {
      color: '#374151',
      priceFormat: { type: 'volume' },
      priceScaleId: 'volume',
    })
    chart.priceScale('volume').applyOptions({
      scaleMargins: { top: 0.8, bottom: 0 },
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
      candleSeriesRef.current = null
      volumeSeriesRef.current = null
    }
  }, [])

  useEffect(() => {
    if (!candles || !candleSeriesRef.current || !volumeSeriesRef.current || !chartRef.current) return

    candleSeriesRef.current.setData(
      candles.map((candle) => ({
        time: candle.time as Time,
        open: candle.open,
        high: candle.high,
        low: candle.low,
        close: candle.close,
      })),
    )

    volumeSeriesRef.current.setData(
      candles.map((candle) => ({
        time: candle.time as Time,
        value: candle.volume,
        color: candle.close >= candle.open ? '#22c55e33' : '#ef444433',
      })),
    )

    // Only auto-fit on the very first data load (or after symbol/timeframe change).
    // Subsequent streaming updates must NOT override the user's scroll/zoom position.
    if (isInitialLoadRef.current) {
      chartRef.current.timeScale().fitContent()
      isInitialLoadRef.current = false
    }
  }, [candles])

  return (
    <div className="glass-surface relative w-full rounded-lg border-glass-border bg-card/70">
      {isLoading && (
        <div className="absolute inset-0 z-10 flex items-center justify-center rounded-lg bg-background/70 backdrop-blur">
          <LoadingSpinner />
        </div>
      )}
      {isError && (
        <div className="absolute inset-0 z-10 flex items-center justify-center rounded-lg bg-background/90 p-4 backdrop-blur">
          <ErrorState error={error} title="Chart data unavailable" onRetry={() => void refetch()} />
        </div>
      )}
      {streamStatus === 'stale' || streamStatus === 'closed' || streamStatus === 'error' ? (
        <div className="absolute bottom-3 left-3 z-10 rounded-lg border border-glass-border bg-background/90 px-3 py-2 text-xs text-muted-foreground shadow-lg backdrop-blur">
          Chart stream {streamStatus}
          {onStreamRetry ? (
            <button className="ml-2 text-primary" type="button" onClick={onStreamRetry}>
              Retry stream
            </button>
          ) : null}
        </div>
      ) : null}
      <div ref={containerRef} className="h-[340px] w-full overflow-hidden rounded-lg" />
    </div>
  )
}
