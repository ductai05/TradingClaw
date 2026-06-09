import { ArrowLeft, ArrowRight, CheckCircle2 } from "lucide-react"
import { useEffect, useState } from "react"
import { useNavigate } from "react-router-dom"

import { Button } from "@/components/ui/button"
import { useAuth } from "@/hooks/use-auth"
import { useCreateProfile } from "@/features/profile/use-profile"
import { rotateCredential } from "@/features/settings/credentials-api"
import { AvatarUploadStep } from "./components/avatar-upload-step"
import { CredentialStep } from "./components/credential-step"
import { InvestmentGoalStep } from "./components/investment-goal-step"
import { OnboardingStepper } from "./components/onboarding-stepper"
import { ReviewStep } from "./components/review-step"
import { RiskLevelStep } from "./components/risk-level-step"
import { WelcomeStep } from "./components/welcome-step"
import { validateStep } from "./onboarding-schema"
import { useOnboarding } from "./use-onboarding"

function focusFirstInvalidField() {
  window.setTimeout(() => {
    const target = document.querySelector<HTMLElement>("[aria-invalid='true']")
    target?.focus()
  }, 0)
}

export default function OnboardingPage() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const createProfileMutation = useCreateProfile()
  const [credentialError, setCredentialError] = useState<string | null>(null)
  const {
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
  } = useOnboarding()

  useEffect(() => {
    if (!draft.fullName && user?.fullName) {
      updateDraft({ fullName: user.fullName })
    }
  }, [draft.fullName, updateDraft, user?.fullName])

  useEffect(() => {
    const hasDraft =
      draft.fullName.trim() ||
      draft.avatarPreviewUrl ||
      draft.riskLevel ||
      draft.investmentGoal.trim() ||
      draft.apiKey.trim() ||
      draft.secretKey.trim()

    if (!hasDraft || createProfileMutation.isSuccess) return undefined

    function handleBeforeUnload(event: BeforeUnloadEvent) {
      event.preventDefault()
      event.returnValue = ""
    }

    window.addEventListener("beforeunload", handleBeforeUnload)
    return () => window.removeEventListener("beforeunload", handleBeforeUnload)
  }, [
    createProfileMutation.isSuccess,
    draft.avatarPreviewUrl,
    draft.fullName,
    draft.investmentGoal,
    draft.riskLevel,
    draft.apiKey,
    draft.secretKey,
  ])

  function handleNext() {
    if (currentStep === 4 && (!draft.apiKey.trim() || !draft.secretKey.trim())) {
      updateDraft({ apiKey: "", secretKey: "" })
      setErrors({})
      setCurrentStep(5)
    } else {
      const moved = goNext()
      if (!moved) focusFirstInvalidField()
    }
  }

  async function submitProfile() {
    setCredentialError(null)
    const allErrors = {
      ...validateStep(0, draft),
      ...validateStep(2, draft),
      ...validateStep(3, draft),
      ...validateStep(4, draft),
    }
    setErrors(allErrors)
    if (Object.keys(allErrors).length > 0 || !draft.riskLevel) {
      focusFirstInvalidField()
      return
    }

    try {
      await createProfileMutation.mutateAsync({
        fullName: draft.fullName.trim(),
        email: user?.email || undefined,
        avatarUrl: draft.avatarPreviewUrl || undefined,
        riskLevel: draft.riskLevel,
        investmentGoal: draft.investmentGoal.trim(),
      })

      if (draft.apiKey.trim() && draft.secretKey.trim()) {
        await rotateCredential({
          apiKey: draft.apiKey.trim(),
          secretKey: draft.secretKey.trim(),
          exchangeName: "binance_testnet",
          keyLabel: draft.keyLabel.trim() || "Binance Testnet API credential",
        })
      }

      navigate("/", { replace: true })
    } catch (err) {
      console.error("Profile onboarding submit failed:", err)
      if (!createProfileMutation.isError) {
        const errorVal = err as { message?: string } | null
        setCredentialError(errorVal?.message || "Failed to configure exchange credential.")
      }
    }
  }

  const footer = (
    <div className="flex flex-col-reverse gap-2 border-t border-border/70 pt-4 sm:flex-row sm:items-center sm:justify-between">
      <Button type="button" variant="outline" disabled={currentStep === 0} onClick={goBack}>
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back
      </Button>
      {currentStep < 5 ? (
        <Button type="button" onClick={handleNext}>
          {currentStep === 1 && !draft.avatarPreviewUrl
            ? "Skip"
            : currentStep === 4 && (!draft.apiKey.trim() || !draft.secretKey.trim())
            ? "Skip"
            : "Continue"}
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Button>
      ) : (
        <Button type="button" disabled={!canSubmit || createProfileMutation.isPending} onClick={() => void submitProfile()}>
          <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
          Create profile
        </Button>
      )}
    </div>
  )

  return (
    <main className="min-h-screen overflow-x-hidden bg-[radial-gradient(circle_at_top_left,rgba(34,197,94,0.16),transparent_28%),linear-gradient(135deg,rgba(15,23,42,0.04),rgba(14,165,233,0.08))] px-4 py-6 text-foreground sm:px-6 lg:px-8">
      <div className="mx-auto grid min-h-[calc(100vh-3rem)] w-full max-w-4xl place-items-center">
        <section className="glass-surface grid w-full gap-5 rounded-lg border border-white/20 bg-background/80 p-4 shadow-xl backdrop-blur-xl sm:p-6">
          <OnboardingStepper currentStep={currentStep} />
          <div className="min-h-[28rem] overflow-hidden">
            <div className="grid gap-5 motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-right-3">
              {currentStep === 0 ? (
                <WelcomeStep
                  error={errors.fullName}
                  fullName={draft.fullName}
                  onFullNameChange={(fullName) => updateDraft({ fullName })}
                />
              ) : null}
              {currentStep === 1 ? (
                <AvatarUploadStep
                  error={errors.avatar}
                  fileName={draft.avatarFileName}
                  previewUrl={draft.avatarPreviewUrl}
                  onAvatarAccepted={(avatarPreviewUrl, avatarFileName) =>
                    updateDraft({ avatarPreviewUrl, avatarFileName })
                  }
                  onAvatarError={(avatar) => setErrors({ avatar })}
                />
              ) : null}
              {currentStep === 2 ? (
                <RiskLevelStep
                  error={errors.riskLevel}
                  riskLevel={draft.riskLevel}
                  onRiskLevelChange={(riskLevel) => updateDraft({ riskLevel })}
                />
              ) : null}
              {currentStep === 3 ? (
                <InvestmentGoalStep
                  error={errors.investmentGoal}
                  investmentGoal={draft.investmentGoal}
                  onInvestmentGoalChange={(investmentGoal) => updateDraft({ investmentGoal })}
                />
              ) : null}
              {currentStep === 4 ? (
                <CredentialStep
                  apiKey={draft.apiKey}
                  secretKey={draft.secretKey}
                  keyLabel={draft.keyLabel}
                  apiKeyError={errors.apiKey}
                  secretKeyError={errors.secretKey}
                  onApiKeyChange={(apiKey) => updateDraft({ apiKey })}
                  onSecretKeyChange={(secretKey) => updateDraft({ secretKey })}
                  onKeyLabelChange={(keyLabel) => updateDraft({ keyLabel })}
                />
              ) : null}
              {currentStep === 5 ? (
                <ReviewStep
                  draft={draft}
                  errorMessage={credentialError || (createProfileMutation.isError ? createProfileMutation.error.message : undefined)}
                  isSubmitting={createProfileMutation.isPending}
                  onRetry={() => void submitProfile()}
                />
              ) : null}
            </div>
          </div>
          {footer}
        </section>
      </div>
    </main>
  )
}
