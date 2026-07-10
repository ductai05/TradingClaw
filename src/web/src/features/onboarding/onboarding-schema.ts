import { CheckCircle2, LineChart, ShieldCheck, TrendingUp } from "lucide-react"
import type { LucideIcon } from "lucide-react"

import type { RiskLevel } from "@/lib/api-contracts"

export type OnboardingStep = 0 | 1 | 2 | 3 | 4 | 5

export interface OnboardingDraft {
  fullName: string
  avatarPreviewUrl: string
  avatarFileName: string
  riskLevel: RiskLevel | null
  investmentGoal: string
  apiKey: string
  secretKey: string
  keyLabel: string
}

export interface OnboardingErrors {
  fullName?: string
  avatar?: string
  riskLevel?: string
  investmentGoal?: string
  apiKey?: string
  secretKey?: string
  keyLabel?: string
}

export interface RiskOption {
  value: RiskLevel
  label: string
  description: string
  icon: LucideIcon
}

export const ONBOARDING_STEPS = [
  "Welcome",
  "Avatar",
  "Risk",
  "Goal",
  "Credential",
  "Review",
] as const

export const RISK_OPTIONS: RiskOption[] = [
  {
    value: "low",
    label: "Conservative",
    description: "Prioritize steadier positions and lower volatility exposure.",
    icon: ShieldCheck,
  },
  {
    value: "medium",
    label: "Balanced",
    description: "Blend controlled risk with room for measured portfolio growth.",
    icon: LineChart,
  },
  {
    value: "high",
    label: "Aggressive",
    description: "Pursue higher upside with wider swings and tighter monitoring.",
    icon: TrendingUp,
  },
]

export const REVIEW_ICON = CheckCircle2
export const MAX_AVATAR_BYTES = 2 * 1024 * 1024
export const ACCEPTED_AVATAR_TYPES = ["image/png", "image/jpeg", "image/webp"]

export function createInitialDraft(): OnboardingDraft {
  return {
    fullName: "",
    avatarPreviewUrl: "",
    avatarFileName: "",
    riskLevel: null,
    investmentGoal: "",
    apiKey: "",
    secretKey: "",
    keyLabel: "",
  }
}

export function validateStep(step: OnboardingStep, draft: OnboardingDraft): OnboardingErrors {
  if (step === 0 && draft.fullName.trim().length < 2) {
    return { fullName: "Enter your full name to continue." }
  }
  if (step === 2 && !draft.riskLevel) {
    return { riskLevel: "Select a risk level to continue." }
  }
  if (step === 3 && draft.investmentGoal.trim().length < 3) {
    return { investmentGoal: "Enter an investment goal to continue." }
  }
  if (step === 4) {
    const errors: OnboardingErrors = {}
    const hasApi = Boolean(draft.apiKey.trim())
    const hasSecret = Boolean(draft.secretKey.trim())
    if (hasApi && !hasSecret) {
      errors.secretKey = "Enter your Binance Testnet Secret key to continue."
    }
    if (hasSecret && !hasApi) {
      errors.apiKey = "Enter your Binance Testnet API key to continue."
    }
    return errors
  }
  return {}
}

export function validateAvatarFile(file: File) {
  if (!ACCEPTED_AVATAR_TYPES.includes(file.type)) {
    return "Choose a PNG, JPG, or WebP image."
  }
  if (file.size > MAX_AVATAR_BYTES) {
    return "Choose an image smaller than 2 MB."
  }
  return null
}
