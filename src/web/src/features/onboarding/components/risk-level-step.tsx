import { CheckCircle2 } from "lucide-react"

import { cn } from "@/lib/utils"
import type { RiskLevel } from "@/lib/api-contracts"
import { RISK_OPTIONS } from "../onboarding-schema"

interface RiskLevelStepProps {
  error?: string
  riskLevel: RiskLevel | null
  onRiskLevelChange: (value: RiskLevel) => void
}

export function RiskLevelStep({ error, onRiskLevelChange, riskLevel }: RiskLevelStepProps) {
  return (
    <div className="grid gap-5">
      <div className="grid gap-1">
        <h2 className="text-xl font-semibold tracking-normal">Choose a risk level</h2>
        <p className="text-sm text-muted-foreground">Pick the profile that best matches your current approach.</p>
      </div>
      <div className="grid gap-3 md:grid-cols-3">
        {RISK_OPTIONS.map((option) => {
          const Icon = option.icon
          const selected = option.value === riskLevel
          return (
            <button
              key={option.value}
              type="button"
              aria-pressed={selected}
              className={cn(
                "grid min-h-40 gap-3 rounded-lg border bg-background/55 p-4 text-left transition-all focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                selected ? "border-primary bg-primary/10 shadow-sm" : "border-border hover:bg-background/80",
              )}
              onClick={() => onRiskLevelChange(option.value)}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-muted text-foreground">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
                {selected ? <CheckCircle2 className="h-5 w-5 text-primary" aria-hidden="true" /> : null}
              </div>
              <div className="grid gap-1">
                <span className="font-semibold">{option.label}</span>
                <span className="text-sm leading-5 text-muted-foreground">{option.description}</span>
              </div>
            </button>
          )
        })}
      </div>
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
    </div>
  )
}
