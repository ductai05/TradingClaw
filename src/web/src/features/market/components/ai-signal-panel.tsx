import { useState } from "react"
import { ArrowLeftRight, Bot as BotIcon, GraduationCap } from "lucide-react"

import { cn } from "@/lib/utils"
import type { Timeframe } from "../types"
import { OrderPanel } from "./order-panel"
import { TutorPanel } from "./tutor-panel"
import { MarketBotsPanel } from "./market-bots-panel"

interface AiSignalPanelProps {
  symbol: string
  timeframe: Timeframe
  onCreateBot?: () => void
}

export function AiSignalPanel({ symbol, onCreateBot = () => {} }: AiSignalPanelProps) {
  const [activeTab, setActiveTab] = useState<"bots" | "order" | "tutor">("bots")

  return (
    <div className="flex h-full flex-col overflow-hidden rounded-lg border border-border bg-card/60 backdrop-blur min-h-[450px]">
      <div className="flex border-b border-border bg-muted/30">
        <button
          className={cn(
            "flex-1 py-3 text-xs font-medium flex items-center justify-center gap-1.5 border-b-2 transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-0",
            activeTab === "bots" ? "border-primary text-primary bg-primary/5" : "border-transparent text-muted-foreground hover:text-foreground",
          )}
          onClick={() => setActiveTab("bots")}
          type="button"
        >
          <BotIcon className="h-3.5 w-3.5" />
          Bots
        </button>
        <button
          className={cn(
            "flex-1 py-3 text-xs font-medium flex items-center justify-center gap-1.5 border-b-2 transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-0",
            activeTab === "order" ? "border-primary text-primary bg-primary/5" : "border-transparent text-muted-foreground hover:text-foreground",
          )}
          onClick={() => setActiveTab("order")}
          type="button"
        >
          <ArrowLeftRight className="h-3.5 w-3.5" />
          Order
        </button>
        <button
          className={cn(
            "flex-1 py-3 text-xs font-medium flex items-center justify-center gap-1.5 border-b-2 transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-0",
            activeTab === "tutor" ? "border-primary text-primary bg-primary/5" : "border-transparent text-muted-foreground hover:text-foreground",
          )}
          onClick={() => setActiveTab("tutor")}
          type="button"
        >
          <GraduationCap className="h-3.5 w-3.5" />
          Tutor
        </button>
      </div>

      <div className="flex-1 overflow-hidden">
        {activeTab === "bots" && (
          <div className="h-full overflow-y-auto p-3 custom-scrollbar-fixed">
            <MarketBotsPanel symbol={symbol} onCreateBot={onCreateBot} />
          </div>
        )}

        {activeTab === "order" && <OrderPanel symbol={symbol} />}

        {activeTab === "tutor" && <TutorPanel symbol={symbol} />}
      </div>
    </div>
  )
}
