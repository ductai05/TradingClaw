import { useCallback, useMemo, useState } from "react"

import {
  createInitialDraft,
  validateStep,
  type OnboardingDraft,
  type OnboardingErrors,
  type OnboardingStep,
} from "./onboarding-schema"

const LAST_STEP: OnboardingStep = 5

function hasErrors(errors: OnboardingErrors) {
  return Object.keys(errors).length > 0
}

export function useOnboarding(initialDraft: OnboardingDraft = createInitialDraft()) {
  const [draft, setDraft] = useState(initialDraft)
  const [currentStep, setCurrentStep] = useState<OnboardingStep>(0)
  const [errors, setErrors] = useState<OnboardingErrors>({})

  const updateDraft = useCallback((values: Partial<OnboardingDraft>) => {
    setDraft((current) => ({ ...current, ...values }))
    setErrors({})
  }, [])

  const goBack = useCallback(() => {
    setErrors({})
    setCurrentStep((step) => (step > 0 ? ((step - 1) as OnboardingStep) : step))
  }, [])

  const goNext = useCallback(() => {
    const nextErrors = validateStep(currentStep, draft)
    setErrors(nextErrors)
    if (hasErrors(nextErrors)) return false
    setCurrentStep((step) => (step < LAST_STEP ? ((step + 1) as OnboardingStep) : step))
    return true
  }, [currentStep, draft])

  const skipAvatar = useCallback(() => {
    setErrors({})
    setCurrentStep(2)
  }, [])

  const canSubmit = useMemo(() => {
    const hasNoCredentials = draft.apiKey.trim().length === 0 && draft.secretKey.trim().length === 0
    const hasBothCredentials = draft.apiKey.trim().length > 0 && draft.secretKey.trim().length > 0
    return (
      draft.fullName.trim().length >= 2 &&
      Boolean(draft.riskLevel) &&
      draft.investmentGoal.trim().length >= 3 &&
      (hasNoCredentials || hasBothCredentials)
    )
  }, [draft.fullName, draft.investmentGoal, draft.riskLevel, draft.apiKey, draft.secretKey])

  return {
    canSubmit,
    currentStep,
    draft,
    errors,
    goBack,
    goNext,
    setCurrentStep,
    setErrors,
    skipAvatar,
    updateDraft,
  }
}
