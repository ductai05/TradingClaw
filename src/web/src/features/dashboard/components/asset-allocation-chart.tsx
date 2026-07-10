import { useMemo, useState } from "react"
import type { SandboxBalance } from "../../market/types"
import { useAssetSummaries } from "../../market/hooks/use-market-data"

interface AssetAllocationChartProps {
  balances: SandboxBalance[]
}

const ASSET_COLORS: Record<string, string> = {
  BTC: "#F7931A", // Bitcoin orange
  ETH: "#627EEA", // Ethereum blue
  SOL: "#14F195", // Solana green
  ADA: "#0033AD", // Cardano blue
  BNB: "#F3BA2F", // BNB yellow
  USDT: "#26A17B", // Tether green
  LTC: "#345D9D", // Litecoin blue/grey
  TRX: "#EC0623", // TRON red
  XRP: "#23292F", // Ripple dark
}

const FALLBACK_COLORS = [
  "hsl(var(--chart-1))",
  "hsl(var(--chart-2))",
  "hsl(var(--chart-3))",
  "hsl(var(--chart-4))",
  "hsl(var(--chart-5))",
]

function getCoordinatesForPercent(percent: number, radius = 40) {
  // 0% at the top (12 o'clock, which is -pi/2 radians)
  const radians = (percent / 100) * 2 * Math.PI - Math.PI / 2
  const x = 50 + radius * Math.cos(radians)
  const y = 50 + radius * Math.sin(radians)
  return [x, y]
}

export function AssetAllocationChart({ balances }: AssetAllocationChartProps) {
  const [hoveredAsset, setHoveredAsset] = useState<string | null>(null)
  const { data: assetQuery } = useAssetSummaries()

  // Dynamic asset prices mapping
  const assetPrices = useMemo(() => {
    const prices: Record<string, number> = { USDT: 1 }
    // Fallback prices
    prices.BTC = 65000
    prices.ETH = 3500
    prices.SOL = 150
    prices.BNB = 600
    prices.ADA = 0.6
    prices.XRP = 0.6
    prices.LTC = 80
    prices.TRX = 0.12

    if (assetQuery?.assets) {
      for (const asset of assetQuery.assets) {
        if (asset.lastPrice !== null && asset.lastPrice !== undefined) {
          prices[asset.baseAsset] = asset.lastPrice
        }
      }
    }
    return prices
  }, [assetQuery])

  // Get supported base assets dynamically
  const supportedAssets = useMemo(() => {
    const assets = new Set(["USDT"])
    const ALLOWED_BASE_ASSETS = ["BNB", "BTC", "ETH", "LTC", "TRX", "XRP", "ADA", "USDT"]
    if (assetQuery?.assets && assetQuery.assets.length > 0) {
      for (const asset of assetQuery.assets) {
        if (ALLOWED_BASE_ASSETS.includes(asset.baseAsset.toUpperCase())) {
          assets.add(asset.baseAsset)
        }
      }
    } else {
      // Hardcoded fallback list matching allowed system symbols
      assets.add("BNB")
      assets.add("BTC")
      assets.add("ETH")
      assets.add("LTC")
      assets.add("TRX")
      assets.add("XRP")
      assets.add("ADA")
    }
    return assets
  }, [assetQuery])

  const data = useMemo(() => {
    const items = balances
      .filter((b) => supportedAssets.has(b.asset))
      .map((b) => {
        const amount = Number(b.free) + Number(b.locked)
        const price = assetPrices[b.asset] ?? 1
        const val = amount * price
        return {
          asset: b.asset,
          amount,
          value: val,
        }
      })
      .filter((i) => i.value > 0)

    items.sort((a, b) => b.value - a.value)

    const totalValue = items.reduce((sum, item) => sum + item.value, 0)
    
    // Calculate raw linear percentages
    const rawItems = items.map((item) => {
      const percentage = totalValue > 0 ? (item.value / totalValue) * 100 : 0
      return {
        ...item,
        percentage,
      }
    })

    // Enforce a minimum slice size of 4% for small values so they are hoverable,
    // while keeping relative proportions for large assets intact.
    const MIN_RENDER_PCT = 4
    let allocatedRenderPct = 0
    const belowMinItems = rawItems.filter(item => item.percentage < MIN_RENDER_PCT)
    const aboveMinItems = rawItems.filter(item => item.percentage >= MIN_RENDER_PCT)

    const renderingPercentages = new Map<string, number>()
    const totalMinAllocation = belowMinItems.length * MIN_RENDER_PCT

    if (aboveMinItems.length === 0 || totalMinAllocation >= 80) {
      // If all are tiny or minimum allocation takes too much space, fallback to linear
      for (const item of rawItems) {
        renderingPercentages.set(item.asset, item.percentage)
      }
    } else {
      // Assign small items to MIN_RENDER_PCT
      for (const item of belowMinItems) {
        renderingPercentages.set(item.asset, MIN_RENDER_PCT)
        allocatedRenderPct += MIN_RENDER_PCT
      }

      // Proportionally scale remaining items into the remaining space
      const remainingPct = Math.max(0, 100 - allocatedRenderPct)
      const totalAboveMinValue = aboveMinItems.reduce((sum, item) => sum + item.value, 0)

      for (const item of aboveMinItems) {
        const renderPct = totalAboveMinValue > 0 
          ? (item.value / totalAboveMinValue) * remainingPct 
          : remainingPct / aboveMinItems.length
        renderingPercentages.set(item.asset, renderPct)
      }
    }

    let currentAngle = 0
    const result = []
    for (let i = 0; i < rawItems.length; i++) {
      const item = rawItems[i]
      const renderingPercentage = renderingPercentages.get(item.asset) ?? item.percentage
      const startAngle = currentAngle
      const endAngle = currentAngle + renderingPercentage
      currentAngle = endAngle
      
      result.push({
        asset: item.asset,
        amount: item.amount,
        value: item.value,
        percentage: item.percentage,
        renderingPercentage,
        startAngle,
        endAngle,
        color: ASSET_COLORS[item.asset] || FALLBACK_COLORS[i % FALLBACK_COLORS.length],
      })
    }
    return result
  }, [balances, supportedAssets, assetPrices])

  if (data.length === 0) {
    return null
  }

  const hoveredItem = hoveredAsset ? data.find((d) => d.asset === hoveredAsset) ?? null : null

  return (
    <div className="relative w-32 h-32 shrink-0">
      <svg viewBox="0 0 100 100" className="w-full h-full">
        {data.map((item) => {
          if (item.renderingPercentage >= 99.9 || data.length === 1) {
            return (
              <circle
                key={item.asset}
                cx="50"
                cy="50"
                r="33"
                fill="none"
                stroke={item.color}
                strokeWidth="14"
                className="transition-all duration-200 cursor-pointer origin-center hover:brightness-110"
                style={{
                  opacity: hoveredAsset === null || hoveredAsset === item.asset ? 1 : 0.4,
                  transform: hoveredAsset === item.asset ? 'scale(1.03)' : 'scale(1)',
                  transformOrigin: '50px 50px',
                }}
                onMouseEnter={() => setHoveredAsset(item.asset)}
                onMouseLeave={() => setHoveredAsset(null)}
              />
            )
          }

          const [startX, startY] = getCoordinatesForPercent(item.startAngle, 40)
          const [endX, endY] = getCoordinatesForPercent(item.endAngle, 40)
          const largeArcFlag = item.renderingPercentage > 50 ? 1 : 0

          // Draw donut slice segment paths
          const [innerStartX, innerStartY] = getCoordinatesForPercent(item.startAngle, 26)
          const [innerEndX, innerEndY] = getCoordinatesForPercent(item.endAngle, 26)

          const pathData = `
            M ${startX} ${startY}
            A 40 40 0 ${largeArcFlag} 1 ${endX} ${endY}
            L ${innerEndX} ${innerEndY}
            A 26 26 0 ${largeArcFlag} 0 ${innerStartX} ${innerStartY}
            Z
          `.trim()

          return (
            <path
              key={item.asset}
              d={pathData}
              fill={item.color}
              className="transition-all duration-200 cursor-pointer origin-center hover:brightness-110"
              style={{
                opacity: hoveredAsset === null || hoveredAsset === item.asset ? 1 : 0.4,
                transform: hoveredAsset === item.asset ? 'scale(1.03)' : 'scale(1)',
                transformOrigin: '50px 50px',
              }}
              onMouseEnter={() => setHoveredAsset(item.asset)}
              onMouseLeave={() => setHoveredAsset(null)}
            />
          )
        })}
      </svg>
      
      {/* Center label displaying details */}
      <div className="absolute inset-0 m-auto w-20 h-20 bg-card rounded-full flex flex-col items-center justify-center shadow-sm pointer-events-none">
        {hoveredItem ? (
          <>
            <span className="text-[10px] font-bold text-muted-foreground leading-none">{hoveredItem.asset}</span>
            <span className="text-sm font-extrabold tabular-nums leading-none mt-0.5">
              {hoveredItem.percentage.toFixed(1)}%
            </span>
            <span className="text-[9px] font-semibold tabular-nums text-muted-foreground leading-none mt-1">
              ${hoveredItem.value.toLocaleString(undefined, { maximumFractionDigits: 0 })}
            </span>
          </>
        ) : (
          <span className="text-[9px] font-medium text-muted-foreground text-center px-1 leading-normal">Allocation</span>
        )}
      </div>
    </div>
  )
}
