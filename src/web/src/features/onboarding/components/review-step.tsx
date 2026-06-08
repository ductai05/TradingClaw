import { AlertTriangle, CheckCircle2 } from "lucide-react"

import { Button } from "@/components/ui/button"
import { RISK_OPTIONS, type OnboardingDraft } from "../onboarding-schema"

interface ReviewStepProps {
  draft: OnboardingDraft
  errorMessage?: string
  isSubmitting: boolean
  onRetry: () => void
}

export function ReviewStep({ draft, errorMessage, isSubmitting, onRetry }: ReviewStepProps) {
  const risk = RISK_OPTIONS.find((option) => option.value === draft.riskLevel)

  return (
    <div className="grid gap-5">
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary">
          <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
        </div>
        <div className="grid gap-1">
          <h2 className="text-xl font-semibold tracking-normal">Review & Confirm</h2>
          <p className="text-sm text-muted-foreground">Confirm these details before creating your profile.</p>
        </div>
      </div>
      <dl className="grid gap-3 rounded-lg border border-border bg-background/55 p-4 text-sm">
        <div className="grid gap-1 sm:grid-cols-[10rem_1fr]">
          <dt className="text-muted-foreground">Full name</dt>
          <dd className="font-medium">{draft.fullName.trim()}</dd>
        </div>
        <div className="grid gap-1 sm:grid-cols-[10rem_1fr]">
          <dt className="text-muted-foreground">Avatar</dt>
          <dd className="font-medium">{draft.avatarFileName || "Skipped"}</dd>
        </div>
        <div className="grid gap-1 sm:grid-cols-[10rem_1fr]">
          <dt className="text-muted-foreground">Risk level</dt>
          <dd className="font-medium">{risk?.label ?? "Not selected"}</dd>
        </div>
        <div className="grid gap-1 sm:grid-cols-[10rem_1fr]">
          <dt className="text-muted-foreground">Investment goal</dt>
          <dd className="font-medium">{draft.investmentGoal.trim()}</dd>
        </div>
        <div className="grid gap-1 sm:grid-cols-[10rem_1fr]">
          <dt className="text-muted-foreground">Binance Testnet Key</dt>
          <dd className="font-medium font-mono">
            {draft.apiKey
              ? draft.apiKey.length > 8
                ? `${draft.apiKey.slice(0, 4)}...${draft.apiKey.slice(-4)}`
                : "****"
              : "Not provided"}
          </dd>
        </div>
      </dl>
      {errorMessage ? (
        <div className="grid gap-3 rounded-lg border border-destructive/30 bg-destructive/10 p-4 text-sm">
          <div className="flex items-center gap-2 font-semibold text-destructive">
            <AlertTriangle className="h-4 w-4" aria-hidden="true" />
            Profile creation failed
          </div>
          <p className="text-muted-foreground">{errorMessage}</p>
          <div>
            <Button type="button" variant="outline" disabled={isSubmitting} onClick={onRetry}>
              Retry submit
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  )
}
