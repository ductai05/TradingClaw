import { useState } from "react"
import { Brain } from "lucide-react"

import { GlassSurface } from "@/components/shared/glass-surface"
import { Badge } from "@/components/ui/badge"
import {
  emptyLLMUsageSummary,
  mockLLMUsageLogs,
  mockLLMUsageSummary,
  type LLMUsageLogEntry,
  type LLMUsageSummary,
} from "../llm-api"
import { LLMProviderConfig } from "./llm-provider-config"
import { LLMUsageDashboard } from "./llm-usage-dashboard"
import { LLMUsageLimits } from "./llm-usage-limits"
import { LLMUsageLog } from "./llm-usage-log"

interface LLMSettingsTabProps {
  usageMode?: "mock" | "empty"
}

function usageForMode(mode: "mock" | "empty"): {
  logs: LLMUsageLogEntry[]
  summary: LLMUsageSummary
} {
  if (mode === "empty") {
    return { logs: [], summary: emptyLLMUsageSummary }
  }
  return { logs: mockLLMUsageLogs, summary: mockLLMUsageSummary }
}

export function LLMSettingsTab({ usageMode = "mock" }: LLMSettingsTabProps) {
  const initialUsage = usageForMode(usageMode)
  const [summary, setSummary] = useState(initialUsage.summary)
  const [logs, setLogs] = useState(initialUsage.logs)
  const [refreshMessage, setRefreshMessage] = useState<string | null>(null)

  function refreshUsage() {
    const next = usageForMode(usageMode)
    setSummary(next.summary)
    setLogs(next.logs)
    setRefreshMessage("Last refreshed manually")
  }

  return (
    <div className="grid gap-4">
      <GlassSurface className="flex flex-col gap-3 p-4" variant="subtle">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h2 className="flex items-center gap-2 text-base font-semibold">
              <Brain className="h-5 w-5 text-primary" aria-hidden="true" />
              AI / LLM Settings
            </h2>
            <p className="mt-1 max-w-3xl text-sm text-muted-foreground">
              Manage provider defaults, local cost guardrails, and usage visibility without enabling live trading or storing provider secrets in the browser.
            </p>
          </div>
          <Badge variant="outline" className="w-fit border-primary/30 bg-primary/10 text-primary">
            Mock usage data
          </Badge>
        </div>
        <p className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-sm text-amber-800 dark:text-amber-200">
          Backend gap: OpenAI-compatible provider persistence and connection testing are not available yet. This tab keeps provider keys out of browser storage and shows the required contract gap.
        </p>
      </GlassSurface>

      <LLMProviderConfig />
      <LLMUsageLimits />
      <LLMUsageDashboard summary={summary} onRefresh={refreshUsage} />
      {refreshMessage ? <p className="text-sm text-muted-foreground">{refreshMessage}</p> : null}
      <LLMUsageLog entries={logs} />
    </div>
  )
}
