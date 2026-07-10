import { useMemo, useState } from "react"
import type { SandboxBalance } from "../../market/types"
import { cn } from "@/lib/utils"

interface AssetAllocationChartProps {
  balances: SandboxBalance[]
}

const COLORS = [
  "hsl(var(--chart-1))",
  "hsl(var(--chart-2))",
  "hsl(var(--chart-3))",
  "hsl(var(--chart-4))",
  "hsl(var(--chart-5))",
]

const FALLBACK_PRICES: Record<string, number> = {
  USDT: 1,
  BTC: 65000,
  ETH: 3500,
  SOL: 150,
  BNB: 600,
  XRP: 0.6,
  USDC: 1,
}

export function AssetAllocationChart({ balances }: AssetAllocationChartProps) {
  const [hoveredAsset, setHoveredAsset] = useState<string | null>(null)

  const data = useMemo(() => {
    const items = balances.map((b) => {
      const amount = Number(b.free) + Number(b.locked)
      const price = FALLBACK_PRICES[b.asset] || 1
      const val = amount * price
      return {
        asset: b.asset,
        amount,
        value: val,
      }
    }).filter(i => i.value > 0)

    items.sort((a, b) => b.value - a.value)

    const totalValue = items.reduce((sum, item) => sum + item.value, 0)

    let currentAngle = 0
    const result = []
    for (let i = 0; i < items.length; i++) {
      const item = items[i]
      const percentage = totalValue > 0 ? (item.value / totalValue) * 100 : 0
      const startAngle = currentAngle
      const endAngle = currentAngle + percentage
      currentAngle = endAngle
      
      result.push({
        ...item,
        percentage,
        startAngle,
        endAngle,
        color: COLORS[i % COLORS.length],
      })
    }
    return result
  }, [balances])

  if (data.length === 0) {
    return null
  }

  const conicGradient = data
    .map((item) => `${item.color} ${item.startAngle}% ${item.endAngle}%`)
    .join(", ")

  return (
    <div className="flex flex-col items-center gap-6 p-4 rounded-lg border border-glass-border/30 bg-muted/10 mt-4">
      <div className="w-full text-left">
        <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Asset Allocation</h4>
      </div>
      
      <div 
        className="relative w-40 h-40 rounded-full shadow-inner transition-transform duration-300 group"
        style={{
          background: `conic-gradient(${conicGradient})`,
        }}
      >
        <div className="absolute inset-0 m-auto w-28 h-28 bg-card rounded-full flex flex-col items-center justify-center shadow-sm opacity-90 transition-opacity">
          {hoveredAsset ? (
            <>
              <span className="text-xs font-bold text-muted-foreground">{hoveredAsset}</span>
              <span className="text-lg font-extrabold tabular-nums">
                {data.find(d => d.asset === hoveredAsset)?.percentage.toFixed(1)}%
              </span>
            </>
          ) : (
            <span className="text-xs font-medium text-muted-foreground text-center px-2">Hover for details</span>
          )}
        </div>
      </div>

      <div className="w-full grid grid-cols-2 gap-2">
        {data.map((item) => (
          <div 
            key={item.asset}
            className={cn(
              "flex items-center justify-between p-2 rounded-md transition-colors text-sm cursor-default",
              hoveredAsset === item.asset ? "bg-muted/50" : "hover:bg-muted/30"
            )}
            onMouseEnter={() => setHoveredAsset(item.asset)}
            onMouseLeave={() => setHoveredAsset(null)}
          >
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full" style={{ backgroundColor: item.color }} />
              <span className="font-medium text-xs">{item.asset}</span>
            </div>
            <div className="text-right">
              <div className="font-semibold text-xs tabular-nums">${item.value.toLocaleString(undefined, { maximumFractionDigits: 0 })}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
