import { useState } from "react"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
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
  onCreated: (bot: Bot) => void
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

export function BotCreationWizard({ onCreated }: BotCreationWizardProps) {
  const [draft, setDraft] = useState<BotDraft>(defaultBotDraft)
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

  return (
    <Card className="glass-surface-strong">
      <CardHeader>
        <CardTitle>Create Bot</CardTitle>
        <div className="mt-3 grid grid-cols-4 gap-2">
          {steps.map((item) => {
            const active = item.id === step
            return (
              <div
                key={item.id}
                aria-current={active ? "step" : undefined}
                className={
                  active
                    ? "rounded-lg border border-primary/30 bg-primary/10 px-2 py-1.5 text-center text-xs font-medium text-primary"
                    : "rounded-lg border border-glass-border bg-background/35 px-2 py-1.5 text-center text-xs text-muted-foreground"
                }
              >
                {item.label}
              </div>
            )
          })}
        </div>
      </CardHeader>
      <CardContent className="min-w-0">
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
      </CardContent>
    </Card>
  )
}
