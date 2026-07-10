import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { TableSkeleton } from "@/components/shared/skeletons"
import { EmptyState } from "@/components/shared/empty-state"
import { ErrorState } from "@/components/shared/error-state"
import { BrainCircuit, ChevronDown, ChevronUp } from "lucide-react"
import { cn } from "@/lib/utils"
import type { SignalRecord } from "../types"

interface SignalHistoryTableProps {
  data: SignalRecord[]
  error?: unknown
  isLoading?: boolean
  isMock?: boolean
  onRetry?: () => void
}

export function SignalHistoryTable({
  data,
  error,
  isLoading,
  onRetry,
}: SignalHistoryTableProps) {
  const [expandedId, setExpandedId] = useState<string | null>(null)

  return (
    <Card className="shadow-sm border-glass-border">
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-sm font-medium">
          <BrainCircuit className="h-4 w-4 text-primary" />
          Simulation Signal History
        </CardTitle>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <TableSkeleton rows={4} />
        ) : error ? (
          <ErrorState error={error} title="Signal history unavailable" onRetry={onRetry} />
        ) : data.length === 0 ? (
          <EmptyState
            icon={BrainCircuit}
            title="No bot simulations yet"
            description="Simulation history will appear here after bots are created or triggered."
          />
        ) : (
        <div className="rounded-md border border-border">
          <div className="grid grid-cols-12 bg-muted/50 p-2 text-xs font-medium text-muted-foreground">
            <div className="col-span-3">Time</div>
            <div className="col-span-2">Symbol</div>
            <div className="col-span-2">Signal</div>
            <div className="col-span-4">Confidence</div>
            <div className="col-span-1 text-right"></div>
          </div>
          <div className="divide-y divide-border">
            {data.map((signal) => (
              <div key={signal.id} className="flex flex-col">
                <div 
                  className="grid grid-cols-12 items-center p-2 text-sm hover:bg-muted/30 cursor-pointer transition-colors"
                  onClick={() => setExpandedId(expandedId === signal.id ? null : signal.id)}
                >
                  <div className="col-span-3 text-muted-foreground text-xs">
                    {new Date(signal.time).toLocaleString(undefined, { 
                      month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' 
                    })}
                  </div>
                  <div className="col-span-2">
                    <p className="font-medium">{signal.symbol}</p>
                    {signal.status && (
                      <p className="text-[10px] text-muted-foreground">
                        Simulation {signal.status.toLowerCase()}
                      </p>
                    )}
                  </div>
                  <div className={cn(
                    "col-span-2 font-bold",
                    signal.type === "BUY" ? "text-emerald-500" : "text-rose-500"
                  )}>
                    {signal.type}
                  </div>
                  <div className="col-span-4 flex items-center gap-2">
                    <div className="h-1.5 w-16 bg-muted rounded-full overflow-hidden">
                      <div 
                        className={cn("h-full", signal.type === "BUY" ? "bg-emerald-500" : "bg-rose-500")}
                        style={{ width: `${signal.confidence * 100}%` }}
                      />
                    </div>
                    <span className="text-xs">{(signal.confidence * 100).toFixed(0)}%</span>
                  </div>
                  <div className="col-span-1 flex justify-end text-muted-foreground">
                    {expandedId === signal.id ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                  </div>
                </div>
                
                {/* Expanded XAI Content */}
                {expandedId === signal.id && (
                  <div className="p-3 bg-muted/20 border-t border-border text-sm animate-in slide-in-from-top-1">
                    <div className="flex gap-2 items-start">
                      <BrainCircuit className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                      <div>
                        <p className="font-medium text-xs text-muted-foreground mb-1">Source: {signal.model}</p>
                        <p className="text-muted-foreground leading-relaxed">
                          {signal.explanation}
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
        )}
      </CardContent>
    </Card>
  )
}
