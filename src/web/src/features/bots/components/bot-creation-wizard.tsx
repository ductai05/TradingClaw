import { useState } from "react"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { cn } from "@/lib/utils"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  notifyBotPendingEvaluation,
  notifyBotRetry,
  notifyBotValidationWarning,
} from "@/components/shared/toast-events"
import { isApiError } from "@/lib/api-errors"
import type { Bot } from "@/types/bot"
import {
  botParametersStepSchema,
  botStrategyStepSchema,
  defaultBotDraft,
  nextWizardStep,
  previousWizardStep,
  preserveDraftForRetry,
  toCreateSimulationInput,
} from "../bot-wizard"
import type { BotDraft, BotWizardStep } from "../types"
import { useCreateBotSimulation } from "../hooks/use-bots"
import { BotCreateResult } from "./bot-create-result"
import { BotParametersStep } from "./bot-parameters-step"
import { BotReviewStep } from "./bot-review-step"
import { BotStrategyStep } from "./bot-strategy-step"

interface BotCreationWizardProps {
  initialDraft?: Partial<BotDraft>
  onCreated: (bot: Bot) => void
  onOpenChange?: (open: boolean) => void
  open?: boolean
}

const steps: Array<{ id: BotWizardStep; label: string }> = [
  { id: "strategy", label: "Strategy" },
  { id: "parameters", label: "Parameters" },
  { id: "review", label: "Review" },
  { id: "result", label: "Result" },
]

function fieldErrors(error: unknown) {
  if (!error || typeof error !== "object" || !("issues" in error)) return {}
  const issues = (error as { issues: { path: (string | number)[]; message: string }[] }).issues
  return Object.fromEntries(issues.map((issue) => [String(issue.path[0]), issue.message]))
}

function currentStepIndex(step: BotWizardStep) {
  return Math.max(0, steps.findIndex((item) => item.id === step))
}

function BotWizardStepper({ step }: { step: BotWizardStep }) {
  const index = currentStepIndex(step)
  const value = index + 1

  return (
    <div className="grid gap-2">
      <div className="flex items-center justify-between gap-3 text-xs text-muted-foreground">
        <span>
          Step {value} of {steps.length}
        </span>
        <span className="font-semibold text-emerald-400">{steps[index]?.label}</span>
      </div>
      <div className="grid grid-cols-4 gap-2">
        {steps.map((item, itemIdx) => {
          const active = item.id === step
          const passed = itemIdx < index
          return (
            <div
              key={item.id}
              aria-current={active ? "step" : undefined}
              className={cn(
                "rounded-lg border px-2 py-2 text-center text-xs transition-all duration-300 select-none",
                active
                  ? "border-emerald-500 bg-emerald-500/20 text-emerald-300 font-bold shadow-[0_0_12px_rgba(16,185,129,0.25)]"
                  : passed
                  ? "border-emerald-600/40 bg-emerald-600/10 text-emerald-400 font-medium"
                  : "border-glass-border bg-background/35 text-muted-foreground/60"
              )}
            >
              {item.label}
            </div>
          )
        })}
      </div>
    </div>
  )
}

export function BotCreationWizard({ initialDraft, onCreated, onOpenChange, open }: BotCreationWizardProps) {
  const [draft, setDraft] = useState<BotDraft>({ ...defaultBotDraft, ...initialDraft })
  const [step, setStep] = useState<BotWizardStep>("strategy")
  const [strategyError, setStrategyError] = useState<string | null>(null)
  const [parameterErrors, setParameterErrors] = useState<Record<string, string>>({})
  const [createdBot, setCreatedBot] = useState<Bot | null>(null)
  const [creationError, setCreationError] = useState<string | null>(null)
  const [submittedDraft, setSubmittedDraft] = useState<BotDraft>(defaultBotDraft)
  const createSimulation = useCreateBotSimulation()

  function goToParameters() {
    const result = botStrategyStepSchema.safeParse(draft)
    if (!result.success) {
      const message = result.error.issues[0]?.message ?? "Strategy values are invalid."
      setStrategyError(message)
      notifyBotValidationWarning(message)
      return
    }
    setDraft({ ...draft, riskLevel: result.data.riskLevel, symbol: result.data.symbol })
    setStrategyError(null)
    setStep(nextWizardStep(step))
  }

  function goToReview() {
    const result = botParametersStepSchema.safeParse(draft)
    if (!result.success) {
      const errors = fieldErrors(result.error)
      setParameterErrors(errors)
      notifyBotValidationWarning(Object.values(errors)[0] ?? "Parameter values are invalid.")
      return
    }
    setParameterErrors({})
    setStep(nextWizardStep(step))
  }

  function createBot() {
    submitDraft(draft)
  }

  function submitDraft(nextDraft: BotDraft, retry = false) {
    const preservedDraft = preserveDraftForRetry(nextDraft)
    setSubmittedDraft(preservedDraft)
    setCreatedBot(null)
    setCreationError(null)
    setStep("result")
    if (retry) {
      notifyBotRetry(preservedDraft.symbol.toUpperCase())
    } else {
      notifyBotPendingEvaluation(preservedDraft.symbol.toUpperCase())
    }
    createSimulation.mutate(toCreateSimulationInput(preservedDraft), {
      onSuccess: (bot) => {
        setCreatedBot(bot)
        setCreationError(null)
        onCreated(bot)
      },
      onError: (error) => {
        setCreatedBot(null)
        setCreationError(
          isApiError(error) ? error.message : "Simulation could not be created.",
        )
      },
    })
  }

  function resetWizard() {
    setDraft(defaultBotDraft)
    setStep("strategy")
    setStrategyError(null)
    setParameterErrors({})
    setCreatedBot(null)
    setCreationError(null)
    setSubmittedDraft(defaultBotDraft)
  }

  const wizardBody = (
    <div className="min-w-0">
      {step === "strategy" ? (
        <BotStrategyStep
          draft={draft}
          error={strategyError}
          onChange={setDraft}
          onNext={goToParameters}
        />
      ) : null}
      {step === "parameters" ? (
        <BotParametersStep
          draft={draft}
          errors={parameterErrors}
          onBack={() => setStep(previousWizardStep(step))}
          onChange={setDraft}
          onNext={goToReview}
        />
      ) : null}
      {step === "review" ? (
        <BotReviewStep
          draft={draft}
          creating={createSimulation.isPending}
          onBack={() => setStep(previousWizardStep(step))}
          onCreate={createBot}
        />
      ) : null}
      {step === "result" ? (
        <BotCreateResult
          bot={createdBot}
          error={creationError}
          onReset={resetWizard}
          onRetry={() => submitDraft(submittedDraft, true)}
          retrying={createSimulation.isPending}
        />
      ) : null}
    </div>
  )

  if (open !== undefined || onOpenChange) {
    return (
      <Dialog open={Boolean(open)} onOpenChange={onOpenChange}>
        <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-3xl lg:max-w-4xl">
          <DialogHeader className="pr-8">
            <DialogTitle>Create Bot</DialogTitle>
            <DialogDescription>
              Configure a backend simulation. Live trading remains disabled.
            </DialogDescription>
          </DialogHeader>
          <BotWizardStepper step={step} />
          {wizardBody}
        </DialogContent>
      </Dialog>
    )
  }

  return (
    <Card className="glass-surface-strong">
      <CardHeader>
        <CardTitle>Create Bot</CardTitle>
        <BotWizardStepper step={step} />
      </CardHeader>
      <CardContent className="min-w-0">{wizardBody}</CardContent>
    </Card>
  )
}
