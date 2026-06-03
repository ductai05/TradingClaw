import { Check } from "lucide-react"

import { ONBOARDING_STEPS, type OnboardingStep } from "../onboarding-schema"

interface OnboardingStepperProps {
  currentStep: OnboardingStep
}

export function OnboardingStepper({ currentStep }: OnboardingStepperProps) {
  return (
    <div className="grid gap-3" aria-label="Onboarding progress">
      <div className="flex items-center justify-between gap-3 text-sm">
        <span className="font-medium text-foreground">Step {currentStep + 1} of {ONBOARDING_STEPS.length}</span>
        <span className="text-muted-foreground">{ONBOARDING_STEPS[currentStep]}</span>
      </div>
      <div className="grid grid-cols-5 gap-2">
        {ONBOARDING_STEPS.map((label, index) => {
          const isActive = index === currentStep
          const isComplete = index < currentStep
          return (
            <div key={label} className="grid min-w-0 gap-1">
              <div
                className={
                  isActive
                    ? "h-2 rounded-full bg-primary"
                    : isComplete
                      ? "h-2 rounded-full bg-emerald-500"
                      : "h-2 rounded-full bg-muted"
                }
              />
              <div className="flex min-h-5 items-center gap-1 text-[0.72rem] text-muted-foreground">
                {isComplete ? <Check className="h-3 w-3 text-emerald-500" aria-hidden="true" /> : null}
                <span className="truncate">{label}</span>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
