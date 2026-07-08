import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { EmptyState } from "@/components/shared/empty-state"
import { cn } from "@/lib/utils"
import type { BacktestTrade } from "../types"

interface TradeLogTableProps {
  trades: BacktestTrade[]
}

const REASON_LABELS: Record<string, string> = {
  take_profit: "Take Profit",
  stop_loss: "Stop Loss",
  trailing_stop: "Trailing Stop",
  signal_exit: "Signal Exit",
  end_of_data: "End of Data",
}

function fmtTime(iso: string): string {
  const d = new Date(iso)
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleString()
}

function fmtPrice(value: string): string {
  const n = Number(value)
  return Number.isFinite(n) ? n.toLocaleString(undefined, { maximumFractionDigits: 8 }) : value
}

export function TradeLogTable({ trades }: TradeLogTableProps) {
  return (
    <Card className="border-glass-border shadow-sm">
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium">Trade Log ({trades.length})</CardTitle>
      </CardHeader>
      <CardContent>
        {trades.length === 0 ? (
          <EmptyState title="No trades" description="This strategy produced no round-trip trades." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-sm">
              <thead>
                <tr className="border-b border-glass-border text-left text-xs text-muted-foreground">
                  <th className="py-2 pr-3 font-medium">Entry</th>
                  <th className="py-2 pr-3 font-medium">Exit</th>
                  <th className="py-2 pr-3 font-medium">Entry Price</th>
                  <th className="py-2 pr-3 font-medium">Exit Price</th>
                  <th className="py-2 pr-3 font-medium">Reason</th>
                  <th className="py-2 pr-3 text-right font-medium">P/L</th>
                  <th className="py-2 text-right font-medium">Return</th>
                </tr>
              </thead>
              <tbody className="tabular-nums">
                {trades.map((trade, i) => {
                  const positive = Number(trade.pnl) >= 0
                  return (
                    <tr key={`${trade.entry_time}-${i}`} className="border-b border-glass-border/60">
                      <td className="py-2 pr-3 text-xs text-muted-foreground">{fmtTime(trade.entry_time)}</td>
                      <td className="py-2 pr-3 text-xs text-muted-foreground">{fmtTime(trade.exit_time)}</td>
                      <td className="py-2 pr-3">{fmtPrice(trade.entry_price)}</td>
                      <td className="py-2 pr-3">{fmtPrice(trade.exit_price)}</td>
                      <td className="py-2 pr-3">
                        <Badge variant="outline" className="text-xs">
                          {REASON_LABELS[trade.exit_reason] ?? trade.exit_reason}
                        </Badge>
                      </td>
                      <td className={cn("py-2 pr-3 text-right", positive ? "text-emerald-500" : "text-red-500")}>
                        {fmtPrice(trade.pnl)}
                      </td>
                      <td className={cn("py-2 text-right", positive ? "text-emerald-500" : "text-red-500")}>
                        {trade.pnl_pct >= 0 ? "+" : ""}
                        {trade.pnl_pct.toFixed(2)}%
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
