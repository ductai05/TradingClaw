import { useState } from 'react'
import { Brain, ArrowLeftRight, GraduationCap } from 'lucide-react'
import { useSignalUnavailable } from '../hooks/use-signal'
import { OrderPanel } from './order-panel'
import { TutorPanel } from './tutor-panel'
import { cn } from '@/lib/utils'

export function AiSignalPanel({ symbol }: { symbol: string }) {
  const [activeTab, setActiveTab] = useState<"signal" | "order" | "tutor">("signal")
  const state = useSignalUnavailable(symbol)

  return (
    <div className="flex flex-col h-full bg-card/60 backdrop-blur rounded-lg border border-border overflow-hidden">
      {/* Tabs */}
      <div className="flex border-b border-border bg-muted/30">
        <button
          className={cn(
            "flex-1 py-3 text-xs font-medium flex items-center justify-center gap-1.5 border-b-2 transition-colors",
            activeTab === "signal" ? "border-primary text-primary bg-primary/5" : "border-transparent text-muted-foreground hover:text-foreground"
          )}
          onClick={() => setActiveTab("signal")}
        >
          <Brain className="h-3.5 w-3.5" />
          Signal
        </button>
        <button
          className={cn(
            "flex-1 py-3 text-xs font-medium flex items-center justify-center gap-1.5 border-b-2 transition-colors",
            activeTab === "order" ? "border-primary text-primary bg-primary/5" : "border-transparent text-muted-foreground hover:text-foreground"
          )}
          onClick={() => setActiveTab("order")}
        >
          <ArrowLeftRight className="h-3.5 w-3.5" />
          Order
        </button>
        <button
          className={cn(
            "flex-1 py-3 text-xs font-medium flex items-center justify-center gap-1.5 border-b-2 transition-colors",
            activeTab === "tutor" ? "border-primary text-primary bg-primary/5" : "border-transparent text-muted-foreground hover:text-foreground"
          )}
          onClick={() => setActiveTab("tutor")}
        >
          <GraduationCap className="h-3.5 w-3.5" />
          Tutor
        </button>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-hidden">
        {activeTab === "signal" && (
          <div className="p-4 space-y-3">
            <div className="flex items-center gap-2">
              <Brain className="h-5 w-5 text-primary" />
              <h3 className="font-semibold text-sm">{state.title}</h3>
            </div>
            <p className="text-sm text-muted-foreground leading-relaxed">
              {state.description}
            </p>
          </div>
        )}
        
        {activeTab === "order" && (
          <OrderPanel symbol={symbol} />
        )}

        {activeTab === "tutor" && (
          <TutorPanel symbol={symbol} />
        )}
      </div>
    </div>
  )
}
