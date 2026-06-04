import { useMemo, useState } from "react"
import { History } from "lucide-react"

import { EmptyState } from "@/components/shared/empty-state"
import { GlassSurface } from "@/components/shared/glass-surface"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import type { LLMUsageLogEntry } from "../llm-api"

interface LLMUsageLogProps {
  entries: LLMUsageLogEntry[]
}

function currency(value: number) {
  return new Intl.NumberFormat("en-US", { currency: "USD", style: "currency" }).format(value)
}

export function LLMUsageLog({ entries }: LLMUsageLogProps) {
  const [filter, setFilter] = useState("")
  const [sortByCost, setSortByCost] = useState(false)

  const visibleEntries = useMemo(() => {
    const normalizedFilter = filter.trim().toLowerCase()
    const filtered = normalizedFilter
      ? entries.filter((entry) =>
          [entry.agent, entry.model, entry.requestId].some((value) =>
            value.toLowerCase().includes(normalizedFilter),
          ),
        )
      : entries

    return [...filtered].sort((a, b) => {
      if (sortByCost) return b.costUsd - a.costUsd
      return b.timestamp.localeCompare(a.timestamp)
    })
  }, [entries, filter, sortByCost])

  return (
    <GlassSurface className="grid gap-4 p-4" variant="strong">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="flex items-center gap-2 text-sm font-semibold">
            <History className="h-4 w-4 text-primary" aria-hidden="true" />
            Usage Log
          </h2>
          <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
            Recent requests with token and cost metadata only. Prompt and completion text are not stored here.
          </p>
        </div>
        <div className="flex flex-col gap-2 sm:min-w-64">
          <Label htmlFor="llm-usage-filter">Filter usage log</Label>
          <div className="flex gap-2">
            <Input
              id="llm-usage-filter"
              placeholder="Model, agent, request"
              value={filter}
              onChange={(event) => setFilter(event.target.value)}
            />
            <Button type="button" variant="outline" onClick={() => setSortByCost((value) => !value)}>
              {sortByCost ? "Cost" : "Newest"}
            </Button>
          </div>
        </div>
      </div>

      {visibleEntries.length === 0 ? (
        <EmptyState
          icon={History}
          title="No LLM usage recorded"
          description="Usage rows will appear here after backend usage APIs are available."
        />
      ) : (
        <div className="overflow-x-auto rounded-lg border border-white/10">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="bg-white/[0.04] text-xs uppercase text-muted-foreground">
              <tr>
                {[
                  "Timestamp",
                  "Model",
                  "Agent",
                  "Prompt Tokens",
                  "Completion Tokens",
                  "Total Tokens",
                  "Cost",
                  "Request ID",
                ].map((column) => (
                  <th key={column} className="px-3 py-2 font-medium" scope="col">
                    {column}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {visibleEntries.map((entry) => (
                <tr key={entry.requestId} className="border-t border-white/10">
                  <td className="px-3 py-2 whitespace-nowrap">{entry.timestamp}</td>
                  <td className="px-3 py-2">{entry.model}</td>
                  <td className="px-3 py-2">{entry.agent}</td>
                  <td className="px-3 py-2 tabular-nums">{entry.promptTokens.toLocaleString()}</td>
                  <td className="px-3 py-2 tabular-nums">{entry.completionTokens.toLocaleString()}</td>
                  <td className="px-3 py-2 tabular-nums">{entry.totalTokens.toLocaleString()}</td>
                  <td className="px-3 py-2 tabular-nums">{currency(entry.costUsd)}</td>
                  <td className="px-3 py-2 font-mono text-xs">{entry.requestId}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </GlassSurface>
  )
}
