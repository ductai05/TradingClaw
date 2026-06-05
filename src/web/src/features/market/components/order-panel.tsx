import { useState } from "react"
import { useSandboxBalances, usePlaceSandboxOrder } from "../hooks/use-sandbox"
import type { SandboxOrderRequest } from "../types"
import { Button } from "@/components/ui/button"
import { notifyInfo } from "@/components/shared/toast-events"
import { Loader2 } from "lucide-react"
import { cn } from "@/lib/utils"

export function OrderPanel({ symbol }: { symbol: string }) {
  const { data: balances, isLoading: loadingBalances } = useSandboxBalances()
  const { mutate: placeOrder, isPending } = usePlaceSandboxOrder()

  const [side, setSide] = useState<"BUY" | "SELL">("BUY")
  const [type, setType] = useState<"MARKET" | "LIMIT">("MARKET")
  const [quantity, setQuantity] = useState("")
  const [price, setPrice] = useState("")

  const baseAsset = symbol.replace("USDT", "")
  
  const quoteBalance = balances?.find(b => b.asset === "USDT")?.free || "0"
  const baseBalance = balances?.find(b => b.asset === baseAsset)?.free || "0"
  
  const availableBalance = side === "BUY" ? quoteBalance : baseBalance
  const availableAsset = side === "BUY" ? "USDT" : baseAsset

  function handlePercentClick(percent: number) {
    if (!availableBalance) return
    const amount = (parseFloat(availableBalance) * percent).toFixed(4)
    // If buying, quantity is in base asset, so we'd divide by price if we had it.
    // For simplicity in sandbox, we just set a rough quantity if market, or exact if we had a price.
    // In a real app this would be more complex. We'll just set it directly for now.
    setQuantity(amount)
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!quantity || isNaN(Number(quantity))) return
    
    const payload: SandboxOrderRequest = {
      symbol,
      side,
      type,
    }

    if (type === "LIMIT") {
      payload.quantity = quantity
      payload.price = price
      payload.time_in_force = "GTC"
    } else {
      if (side === "BUY") {
        payload.quote_order_qty = quantity
      } else {
        payload.quantity = quantity
      }
    }

    placeOrder(
      payload,
      {
        onSuccess: (res) => {
          notifyInfo(
            `Sandbox Order ${res.status}`,
            `${res.side} ${res.executedQty || quantity} ${symbol} ${res.price ? `at ${res.price}` : ""}`,
          )
          setQuantity("")
          setPrice("")
        }
      }
    )
  }

  return (
    <div className="flex flex-col h-full bg-card/60 backdrop-blur rounded-lg border border-border overflow-hidden">
      <div className="flex items-center justify-between p-3 border-b border-border bg-muted/30">
        <div className="flex bg-muted rounded-md p-0.5 w-full">
          <button
            type="button"
            className={cn(
              "flex-1 py-1.5 text-xs font-semibold rounded-sm transition-colors",
              side === "BUY" ? "bg-emerald-500 text-white shadow-sm" : "text-muted-foreground hover:text-foreground"
            )}
            onClick={() => setSide("BUY")}
          >
            BUY
          </button>
          <button
            type="button"
            className={cn(
              "flex-1 py-1.5 text-xs font-semibold rounded-sm transition-colors",
              side === "SELL" ? "bg-rose-500 text-white shadow-sm" : "text-muted-foreground hover:text-foreground"
            )}
            onClick={() => setSide("SELL")}
          >
            SELL
          </button>
        </div>
      </div>

      <div className="p-4 space-y-4 flex-1">
        <div className="flex items-center gap-4 text-sm mb-4">
          <label className="flex items-center gap-1.5 cursor-pointer">
            <input 
              type="radio" 
              name="orderType" 
              checked={type === "MARKET"} 
              onChange={() => setType("MARKET")} 
              className="accent-primary"
            />
            Market
          </label>
          <label className="flex items-center gap-1.5 cursor-pointer">
            <input 
              type="radio" 
              name="orderType" 
              checked={type === "LIMIT"} 
              onChange={() => setType("LIMIT")} 
              className="accent-primary"
            />
            Limit
          </label>
        </div>

        <div className="flex justify-between text-xs text-muted-foreground mb-1">
          <span>Avail</span>
          <span>
            {loadingBalances ? "..." : parseFloat(availableBalance).toLocaleString(undefined, { maximumFractionDigits: 4 })} {availableAsset}
          </span>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          {type === "LIMIT" && (
            <div className="space-y-1">
              <label className="text-xs text-muted-foreground">Price (USDT)</label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="w-full bg-background border border-border rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-primary"
                placeholder="0.00"
                required={type === "LIMIT"}
              />
            </div>
          )}

          <div className="space-y-1">
            <label className="text-xs text-muted-foreground">
              {type === "MARKET" && side === "BUY" ? "Amount (USDT)" : `Quantity (${baseAsset})`}
            </label>
            <input
              type="number"
              step={type === "MARKET" && side === "BUY" ? "0.01" : "0.0001"}
              min="0"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              className="w-full bg-background border border-border rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-primary"
              placeholder="0.00"
              required
            />
          </div>

          <div className="flex gap-1 pt-1">
            {[0.25, 0.5, 0.75, 1].map((pct) => (
              <button
                key={pct}
                type="button"
                onClick={() => handlePercentClick(pct)}
                className="flex-1 py-1 text-[10px] bg-muted/50 hover:bg-muted rounded text-muted-foreground transition-colors"
              >
                {pct * 100}%
              </button>
            ))}
          </div>

          <div className="pt-4">
            <Button 
              type="submit" 
              className={cn("w-full", side === "BUY" ? "bg-emerald-500 hover:bg-emerald-600 text-white" : "bg-rose-500 hover:bg-rose-600 text-white")}
              disabled={isPending || !quantity}
            >
              {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {side === "BUY" ? "Buy" : "Sell"} {baseAsset}
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}
