import { Circle } from "lucide-react"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import type { SimulationEvent } from "../types"

interface SimulationHistoryTimelineProps {
  events: SimulationEvent[]
}

export function SimulationHistoryTimeline({ events }: SimulationHistoryTimelineProps) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium">Simulation History</CardTitle>
      </CardHeader>
      <CardContent>
        {events.length === 0 ? (
          <p className="text-sm text-muted-foreground">No simulation events yet.</p>
        ) : (
          <ol className="space-y-3">
            {events.map((event) => (
              <li key={event.id} className="grid grid-cols-[18px_1fr] gap-3">
                <Circle className="mt-1 h-3 w-3 fill-primary text-primary" aria-hidden="true" />
                <div>
                  <div className="text-sm font-medium">{event.label}</div>
                  <div className="text-xs text-muted-foreground">{event.detail}</div>
                  <div className="mt-1 text-xs text-muted-foreground">
                    {new Date(event.timestamp).toLocaleString()}
                  </div>
                </div>
              </li>
            ))}
          </ol>
        )}
      </CardContent>
    </Card>
  )
}
