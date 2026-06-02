import { useState } from "react"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { notifyWarning } from "@/components/shared/toast-events"
import { isApiError } from "@/lib/api-errors"
import type { Bot } from "@/types/bot"
import {
  botParametersStepSchema,
  botStrategyStepSchema,
  defaultBotDraft,
  nextWizardStep,
  previousWizardStep,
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
  const createSimulation = useCreateBotSimulation()

  function goToParameters() {
    const result = botStrategyStepSchema.safeParse(draft)
    if (!result.success) {
      const message = result.error.issues[0]?.message ?? "Strategy values are invalid."
      setStrategyError(message)
      notifyWarning("Validation error", message)
      return
    }
    setDraft({ ...draft, symbol: result.data.symbol })
    setStrategyError(null)
    setStep(nextWizardStep(step))
  }

  function goToReview() {
    const result = botParametersStepSchema.safeParse(draft)
    if (!result.success) {
      const errors = fieldErrors(result.error)
      setParameterErrors(errors)
      notifyWarning("Validation error", Object.values(errors)[0] ?? "Parameter values are invalid.")
      return
    }
    setParameterErrors({})
    setStep(nextWizardStep(step))
  }

  function createBot() {
    createSimulation.mutate(toCreateSimulationInput(draft), {
      onSuccess: (bot) => {
        setCreatedBot(bot)
        setCreationError(null)
        setStep("result")
        onCreated(bot)
      },
      onError: (error) => {
        setCreatedBot(null)
        setCreationError(
          isApiError(error) ? error.message : "Simulation could not be created.",
        )
        setStep("result")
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
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Create Bot</CardTitle>
      </CardHeader>
      <CardContent>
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
          <BotCreateResult bot={createdBot} error={creationError} onReset={resetWizard} />
        ) : null}
      </CardContent>
    </Card>
  )
}
