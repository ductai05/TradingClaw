import {
  DndContext,
  type DragEndEvent,
  PointerSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core"
import {
  SortableContext,
  verticalListSortingStrategy,
  useSortable,
} from "@dnd-kit/sortable"
import { CSS } from "@dnd-kit/utilities"
import { GripVertical, X } from "lucide-react"
import { Link } from "react-router-dom"

import { Button } from "@/components/ui/button"
import { useMarketStream } from "../hooks/use-market-stream"
import { useWatchlistStore } from "../stores/watchlist-store"

interface WatchlistSidebarProps {
  selectedSymbol: string
}

function WatchlistRow({ selected, symbol }: { selected: boolean; symbol: string }) {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({ id: symbol })
  const removeSymbol = useWatchlistStore((state) => state.removeSymbol)
  const stream = useMarketStream(symbol)

  return (
    <div
      ref={setNodeRef}
      className={
        selected
          ? "flex items-center gap-2 rounded-lg border border-primary/30 bg-primary/10 px-2 py-2"
          : "flex items-center gap-2 rounded-lg border border-border bg-card px-2 py-2"
      }
      style={{ transform: CSS.Transform.toString(transform), transition }}
    >
      <Button
        type="button"
        size="icon-sm"
        variant="ghost"
        aria-label={`Drag ${symbol}`}
        {...attributes}
        {...listeners}
      >
        <GripVertical className="h-4 w-4" aria-hidden="true" />
      </Button>
      <Link className="min-w-0 flex-1 text-sm" to={`/market/${symbol}`}>
        <span className="block truncate font-medium">{symbol}</span>
        <span className="block text-xs text-muted-foreground">stream {stream.status}</span>
      </Link>
      <Button
        type="button"
        size="icon-sm"
        variant="ghost"
        aria-label={`Remove ${symbol}`}
        onClick={() => removeSymbol(symbol)}
      >
        <X className="h-4 w-4" aria-hidden="true" />
      </Button>
    </div>
  )
}

export function WatchlistSidebar({ selectedSymbol }: WatchlistSidebarProps) {
  const sensors = useSensors(useSensor(PointerSensor))
  const { error, reorderSymbols, symbols } = useWatchlistStore()

  function handleDragEnd(event: DragEndEvent) {
    const active = String(event.active.id)
    const over = event.over?.id ? String(event.over.id) : null
    if (over) reorderSymbols(active, over)
  }

  return (
    <aside className="grid gap-3 rounded-lg border border-border bg-card p-3">
      <div>
        <h2 className="text-sm font-medium">Watchlist</h2>
        {error ? <p className="mt-1 text-xs text-destructive">{error}</p> : null}
      </div>
      <DndContext sensors={sensors} onDragEnd={handleDragEnd}>
        <SortableContext items={symbols} strategy={verticalListSortingStrategy}>
          <div className="grid gap-2">
            {symbols.map((symbol) => (
              <WatchlistRow
                key={symbol}
                selected={symbol === selectedSymbol}
                symbol={symbol}
              />
            ))}
          </div>
        </SortableContext>
      </DndContext>
    </aside>
  )
}
