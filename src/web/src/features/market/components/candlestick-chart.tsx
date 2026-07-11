import { useEffect, useRef, useState, type MouseEvent as ReactMouseEvent } from 'react'
import {
  CandlestickSeries,
  ColorType,
  createChart,
  HistogramSeries,
  LineSeries,
  LineStyle,
  type IChartApi,
  type ISeriesApi,
  type Time,
  type SeriesMarker,
  createSeriesMarkers,
} from 'lightweight-charts'
import { ErrorState } from '@/components/shared/error-state'
import { LoadingSpinner } from '@/components/shared/loading-spinner'
import { Button } from '@/components/ui/button'
import type { KronosForecastPoint, MlAnomalyHistoryRecord } from '@/features/ml/ml-api'
import { useCandles } from '../hooks/use-candles'

// A single glitched tick (bad stream/mock bar) can carry a wick many times the
// typical bar range. Because the price scale auto-scales to the visible high/low,
// one such spike flattens every normal candle into a line. Clamp wicks that exceed
// this multiple of the dataset's median range — a relative test, so it works across
// timeframes and price levels without a hardcoded percentage.
const OUTLIER_RANGE_FACTOR = 8

function sanitizeCandles<T extends { open: number; high: number; low: number; close: number }>(
  candles: T[],
): T[] {
  const valid = candles.filter(
    (c) =>
      c.open > 0 &&
      c.high > 0 &&
      c.low > 0 &&
      c.close > 0 &&
      c.high >= c.low &&
      c.high >= Math.max(c.open, c.close) &&
      c.low <= Math.min(c.open, c.close),
  )
  if (valid.length < 5) return valid

  const ranges = valid.map((c) => c.high - c.low).sort((a, b) => a - b)
  const medianRange = ranges[Math.floor(ranges.length / 2)]
  if (medianRange <= 0) return valid

  const maxRange = medianRange * OUTLIER_RANGE_FACTOR

  // Clamp (don't drop) so the trusted body still renders; only trim the glitch wick.
  return valid.map((c) => {
    if (c.high - c.low <= maxRange) return c
    const bodyHigh = Math.max(c.open, c.close)
    const bodyLow = Math.min(c.open, c.close)
    return {
      ...c,
      high: Math.min(c.high, bodyHigh + maxRange),
      low: Math.max(c.low, bodyLow - maxRange),
    }
  })
}

interface CandlestickChartProps {
  forecastConfidence?: number | null
  forecastHorizon?: number | null
  forecastPoints?: KronosForecastPoint[]
  anomalyHistoryPoints?: MlAnomalyHistoryRecord[]
  onCreateBot?: (price: number) => void
  onStreamRetry?: () => void
  symbol: string
  streamStatus?: string
  timeframe?: string
}

type PriceLineHandle = unknown

type PriceLineCapableSeries = ISeriesApi<'Candlestick'> & {
  coordinateToPrice?: (coordinate: number) => number | null
  createPriceLine?: (options: {
    axisLabelVisible?: boolean
    color?: string
    lineStyle?: number
    lineWidth?: number
    price: number
    title?: string
  }) => PriceLineHandle
  removePriceLine?: (line: PriceLineHandle) => void
}

export function CandlestickChart({
  forecastConfidence,
  forecastHorizon,
  forecastPoints,
  anomalyHistoryPoints,
  onCreateBot,
  onStreamRetry,
  streamStatus = 'idle',
  symbol,
  timeframe = '1h',
}: CandlestickChartProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const chartRef = useRef<IChartApi | null>(null)
  const candleSeriesRef = useRef<ISeriesApi<'Candlestick'> | null>(null)
  const volumeSeriesRef = useRef<ISeriesApi<'Histogram'> | null>(null)
  const forecastSeriesRef = useRef<ISeriesApi<'Line'> | null>(null)
  const isInitialLoadRef = useRef(true)
  const priceLineRef = useRef<PriceLineHandle | null>(null)
  const markersApiRef = useRef<{ setMarkers: (markers: SeriesMarker<Time>[]) => void } | null>(null)
  const [hasHorizontalLine, setHasHorizontalLine] = useState(false)
  const [contextMenu, setContextMenu] = useState<{
    left: number
    price: number | null
    top: number
  } | null>(null)
  const { data: candles, error, isError, isLoading, refetch } = useCandles(symbol, 'binance', timeframe)

  // Reset initial-load flag when symbol or timeframe changes
  useEffect(() => {
    isInitialLoadRef.current = true
  }, [symbol, timeframe])

  useEffect(() => {
    if (!containerRef.current) return

    const containerHeight = containerRef.current.clientHeight || 420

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
        autoScale: true,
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
        // Prevent dragging into the infinite-empty-past or future
        fixLeftEdge: true,
        fixRightEdge: true,
      },
      width: containerRef.current.clientWidth,
      height: containerHeight,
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

    // Kronos forecast overlay — dashed line on the main price scale
    forecastSeriesRef.current = chart.addSeries(LineSeries, {
      color: '#a78bfa',
      lineWidth: 2,
      lineStyle: LineStyle.Dashed,
      crosshairMarkerVisible: true,
      priceLineVisible: false,
      lastValueVisible: true,
      title: 'Forecast',
    })

    chartRef.current = chart

    const resizeObserver = new ResizeObserver(() => {
      if (containerRef.current && chartRef.current) {
        chartRef.current.applyOptions({
          width: containerRef.current.clientWidth,
          height: containerRef.current.clientHeight,
        })
      }
    })
    resizeObserver.observe(containerRef.current)

    return () => {
      resizeObserver.disconnect()
      chart.remove()
      chartRef.current = null
      candleSeriesRef.current = null
      volumeSeriesRef.current = null
      forecastSeriesRef.current = null
      priceLineRef.current = null
      markersApiRef.current = null
    }
  }, [])

  useEffect(() => {
    if (!candles || !candleSeriesRef.current || !volumeSeriesRef.current || !chartRef.current) return

    const validCandles = sanitizeCandles(candles)

    candleSeriesRef.current.setData(
      validCandles.map((candle) => ({
        time: candle.time as Time,
        open: candle.open,
        high: candle.high,
        low: candle.low,
        close: candle.close,
      })),
    )

    volumeSeriesRef.current.setData(
      validCandles.map((candle) => ({
        time: candle.time as Time,
        value: candle.volume,
        color: candle.close >= candle.open ? '#22c55e33' : '#ef444433',
      })),
    )

    // Only auto-zoom on the very first data load (or after symbol/timeframe change).
    // Subsequent streaming updates must NOT override the user's scroll/zoom position.
    if (isInitialLoadRef.current && validCandles.length > 0) {
      const timeScale = chartRef.current.timeScale()
      const showCount = Math.min(validCandles.length, 80)
      timeScale.setVisibleLogicalRange({
        from: validCandles.length - showCount,
        to: validCandles.length + 3,
      })
      isInitialLoadRef.current = false
    }
  }, [candles, symbol, timeframe])

  // Kronos forecast overlay data
  useEffect(() => {
    if (!forecastSeriesRef.current) return

    if (!forecastPoints || forecastPoints.length === 0) {
      forecastSeriesRef.current.setData([])
      return
    }

    // Build line data from forecast points that have a valid close value
    const lineData = forecastPoints
      .filter((pt) => pt.close !== null && pt.close !== undefined)
      .map((pt) => ({
        time: (Math.floor(new Date(pt.timestamp).getTime() / 1000)) as Time,
        value: pt.close as number,
      }))
      .sort((a, b) => (a.time as number) - (b.time as number))

    // Bridge: connect last real candle to first forecast point for visual continuity
    if (candles && candles.length > 0 && lineData.length > 0) {
      const lastCandle = candles[candles.length - 1]
      const bridgeTime = lastCandle.time as Time
      // Only prepend if bridge time is before first forecast time
      if ((bridgeTime as number) < (lineData[0].time as number)) {
        lineData.unshift({ time: bridgeTime, value: lastCandle.close })
      }
    }

    forecastSeriesRef.current.setData(lineData)
  }, [forecastPoints, candles])

  // Isolation Forest anomaly markers
  useEffect(() => {
    if (!candleSeriesRef.current || !candles) return

    const markers: SeriesMarker<Time>[] = []
    const validCandles = sanitizeCandles(candles)

    if (anomalyHistoryPoints && anomalyHistoryPoints.length > 0) {
      for (const anomaly of anomalyHistoryPoints) {
        if (!anomaly.isAnomaly) continue

        const anomalyTime = Math.floor(new Date(anomaly.generatedAt).getTime() / 1000)

        // Find the closest candle timestamp (lightweight-charts time is in seconds)
        const matchingCandle = validCandles.find((c) => {
          const timeDiff = Math.abs(c.time - anomalyTime)
          // Match if within 60 seconds
          return timeDiff < 60
        })

        if (matchingCandle) {
          markers.push({
            time: matchingCandle.time as Time,
            position: 'aboveBar',
            color: anomaly.severity === 'high' ? '#ef4444' : '#f59e0b', // Red for high, Amber for medium/others
            shape: 'circle',
            text: 'Anomaly',
            size: 1,
          })
        }
      }
      // Sort markers chronologically (required by lightweight-charts)
      markers.sort((a, b) => (a.time as number) - (b.time as number));
    }

    if (!markersApiRef.current) {
      markersApiRef.current = createSeriesMarkers(candleSeriesRef.current, markers)
    } else {
      markersApiRef.current.setMarkers(markers)
    }
  }, [anomalyHistoryPoints, candles])

  function handleContextMenu(event: ReactMouseEvent<HTMLDivElement>) {
    event.preventDefault()
    const rect = event.currentTarget.getBoundingClientRect()
    const series = candleSeriesRef.current as PriceLineCapableSeries | null
    const price = series?.coordinateToPrice?.(event.clientY - rect.top) ?? null
    setContextMenu({
      left: Math.min(event.clientX - rect.left, Math.max(rect.width - 220, 0)),
      price,
      top: Math.min(event.clientY - rect.top, Math.max(rect.height - 150, 0)),
    })
  }

  function addHorizontalLine() {
    const series = candleSeriesRef.current as PriceLineCapableSeries | null
    if (!series || contextMenu?.price === null || contextMenu?.price === undefined) return
    if (priceLineRef.current && series.removePriceLine) {
      series.removePriceLine(priceLineRef.current)
    }
    priceLineRef.current = series.createPriceLine?.({
      axisLabelVisible: true,
      color: '#f59e0b',
      lineStyle: 2,
      lineWidth: 1,
      price: contextMenu.price,
      title: `Line ${contextMenu.price.toFixed(2)}`,
    }) ?? null
    setHasHorizontalLine(Boolean(priceLineRef.current))
    setContextMenu(null)
  }

  function handleCreateBot() {
    if (contextMenu?.price === null || contextMenu?.price === undefined) return
    addHorizontalLine()
    onCreateBot?.(contextMenu.price)
  }

  function clearHorizontalLine() {
    const series = candleSeriesRef.current as PriceLineCapableSeries | null
    if (priceLineRef.current && series?.removePriceLine) {
      series.removePriceLine(priceLineRef.current)
    }
    priceLineRef.current = null
    setHasHorizontalLine(false)
    setContextMenu(null)
  }

  // Build the forecast info badge text
  const forecastBadge =
    forecastPoints && forecastPoints.length > 0
      ? `Horizon: ${forecastHorizon ?? forecastPoints.length} candles${forecastConfidence != null ? ` · ${(forecastConfidence * 100).toFixed(0)}%` : ''}`
      : null

  return (
    <div
      className="glass-surface relative w-full rounded-lg border-glass-border bg-card/70"
      onContextMenu={handleContextMenu}
      onClick={() => setContextMenu(null)}
    >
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
      {forecastBadge ? (
        <div className="absolute right-3 top-3 z-10 flex items-center gap-1.5 rounded-md border border-violet-500/30 bg-violet-500/10 px-2.5 py-1 text-[11px] font-medium text-violet-300 shadow-lg backdrop-blur">
          <span className="inline-block h-2 w-2 rounded-full bg-violet-400" aria-hidden="true" />
          {forecastBadge}
        </div>
      ) : null}
      {contextMenu ? (
        <div
          className="absolute z-20 w-52 rounded-lg border border-border bg-popover p-2 text-sm text-popover-foreground shadow-xl"
          style={{ left: contextMenu.left, top: contextMenu.top }}
          role="menu"
          aria-label="Chart actions"
          onClick={(event) => event.stopPropagation()}
        >
          <div className="mb-2 px-2 py-1 text-xs text-muted-foreground">
            {contextMenu.price ? `Price ${contextMenu.price.toFixed(2)}` : "Chart actions"}
          </div>
          <Button
            className="w-full justify-start"
            disabled
            size="sm"
            type="button"
            variant="ghost"
          >
            Place sandbox order
          </Button>
          <Button
            className="w-full justify-start text-emerald-400 hover:text-emerald-300 hover:bg-emerald-500/10"
            disabled={contextMenu.price === null}
            size="sm"
            type="button"
            variant="ghost"
            onClick={handleCreateBot}
          >
            Create bot at price
          </Button>
          <Button
            className="w-full justify-start"
            disabled={contextMenu.price === null}
            size="sm"
            type="button"
            variant="ghost"
            onClick={addHorizontalLine}
          >
            Add horizontal line
          </Button>
          <Button
            className="w-full justify-start"
            disabled={!hasHorizontalLine}
            size="sm"
            type="button"
            variant="ghost"
            onClick={clearHorizontalLine}
          >
            Clear drawing
          </Button>
        </div>
      ) : null}
      <div ref={containerRef} className="h-[420px] w-full overflow-hidden rounded-lg" />
    </div>
  )
}
