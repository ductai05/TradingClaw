import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Play } from "lucide-react"
import {
  BacktestRequestSchema,
  BACKTEST_STRATEGIES,
  STRATEGY_LABELS,
  SUPPORTED_INTERVALS,
  type BacktestConfig,
  type BacktestInterval,
  type BacktestRequest,
  type BacktestStrategy,
} from "../types"

interface BacktestFormProps {
  onRun: (request: BacktestRequest) => void
  isRunning?: boolean
}

export function BacktestForm({ onRun, isRunning }: BacktestFormProps) {
  const [symbol, setSymbol] = useState("BTCUSDT")
  const [interval, setInterval] = useState<BacktestInterval>("1h")
  const [limit, setLimit] = useState("500")
  const [capital, setCapital] = useState("10000")
  const [strategy, setStrategy] = useState<BacktestStrategy>("sma_crossover")

  // Strategy params.
  const [fastPeriod, setFastPeriod] = useState("10")
  const [slowPeriod, setSlowPeriod] = useState("30")
  const [trailingPct, setTrailingPct] = useState("5")
  const [takeProfitPct, setTakeProfitPct] = useState("10")
  const [stopLossPct, setStopLossPct] = useState("5")

  const [error, setError] = useState<string | null>(null)

  function buildConfig(): BacktestConfig {
    if (strategy === "sma_crossover") {
      return {
        strategy: "sma_crossover",
        fast_period: Number(fastPeriod),
        slow_period: Number(slowPeriod),
      }
    }
    if (strategy === "trailing_stop") {
      return { strategy: "trailing_stop", trailing_distance_pct: Number(trailingPct) }
    }
    return {
      strategy: "oco",
      take_profit_pct: Number(takeProfitPct),
      stop_loss_pct: Number(stopLossPct),
    }
  }

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault()
    setError(null)
    const candidate = {
      symbol: symbol.trim().toUpperCase(),
      interval,
      limit: Number(limit),
      initial_capital: Number(capital),
      config: buildConfig(),
    }
    const parsed = BacktestRequestSchema.safeParse(candidate)
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Invalid backtest configuration")
      return
    }
    onRun(parsed.data)
  }

  return (
    <Card className="border-glass-border shadow-sm">
      <CardHeader className="pb-3">
        <CardTitle className="text-sm font-medium">Strategy Configuration</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4" aria-label="Backtest configuration">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-1.5">
              <Label htmlFor="bt-symbol">Symbol</Label>
              <Input
                id="bt-symbol"
                value={symbol}
                onChange={(e) => setSymbol(e.target.value)}
                placeholder="BTCUSDT"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="bt-interval">Interval</Label>
              <Select value={interval} onValueChange={(v) => setInterval(v as BacktestInterval)}>
                <SelectTrigger id="bt-interval">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {SUPPORTED_INTERVALS.map((iv) => (
                    <SelectItem key={iv} value={iv}>
                      {iv}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="bt-limit">Candles</Label>
              <Input
                id="bt-limit"
                type="number"
                value={limit}
                onChange={(e) => setLimit(e.target.value)}
                min={10}
                max={1000}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="bt-capital">Capital ($)</Label>
              <Input
                id="bt-capital"
                type="number"
                value={capital}
                onChange={(e) => setCapital(e.target.value)}
                min={1}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="bt-strategy">Strategy</Label>
            <Select value={strategy} onValueChange={(v) => setStrategy(v as BacktestStrategy)}>
              <SelectTrigger id="bt-strategy">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {BACKTEST_STRATEGIES.map((s) => (
                  <SelectItem key={s} value={s}>
                    {STRATEGY_LABELS[s]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {strategy === "sma_crossover" && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="bt-fast">Fast SMA period</Label>
                <Input id="bt-fast" type="number" value={fastPeriod} onChange={(e) => setFastPeriod(e.target.value)} min={1} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="bt-slow">Slow SMA period</Label>
                <Input id="bt-slow" type="number" value={slowPeriod} onChange={(e) => setSlowPeriod(e.target.value)} min={2} />
              </div>
            </div>
          )}

          {strategy === "trailing_stop" && (
            <div className="space-y-1.5">
              <Label htmlFor="bt-trailing">Trailing distance (%)</Label>
              <Input id="bt-trailing" type="number" step="0.1" value={trailingPct} onChange={(e) => setTrailingPct(e.target.value)} min={0} />
            </div>
          )}

          {strategy === "oco" && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="bt-tp">Take profit (%)</Label>
                <Input id="bt-tp" type="number" step="0.1" value={takeProfitPct} onChange={(e) => setTakeProfitPct(e.target.value)} min={0} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="bt-sl">Stop loss (%)</Label>
                <Input id="bt-sl" type="number" step="0.1" value={stopLossPct} onChange={(e) => setStopLossPct(e.target.value)} min={0} />
              </div>
            </div>
          )}

          {error && <p className="text-sm text-red-500" role="alert">{error}</p>}

          <Button type="submit" disabled={isRunning} className="w-full sm:w-auto">
            <Play className="h-4 w-4" />
            {isRunning ? "Running…" : "Run Backtest"}
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}
