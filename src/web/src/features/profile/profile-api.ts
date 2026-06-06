import { api } from "@/lib/api-client"
import { API_ENDPOINTS, type ProfileDto, type RiskLevel } from "@/lib/api-contracts"
import type { NormalizedApiError } from "@/lib/api-errors"
import { statusFromError, type ProtectedWorkflowStatus } from "@/lib/protected-workflow-state"
import type { ProfileFormValues } from "@/features/settings/types"
import type { AuthUser } from "@/features/auth/types"

export interface Profile {
  id?: string
  email?: string
  fullName: string
  avatarUrl: string
  riskLevel: RiskLevel
  investmentGoal?: string
  onboardingCompleted?: boolean
  userState?: string
  updatedAt?: string
}

export interface ProfileCreateInput {
  fullName: string
  email?: string
  avatarUrl?: string | null
  riskLevel: RiskLevel
  investmentGoal: string
}

export const AVATAR_UPLOAD_CONTRACT = {
  description:
    "Profile avatar upload contract is not available yet. The UI can display existing avatar URLs but must not accept raw image uploads until backend storage and moderation rules are documented.",
  requiredBackendContract: [
    "avatar upload endpoint",
    "maximum file size and MIME allowlist",
    "storage location and signed URL behavior",
    "profile avatar_url update semantics",
  ],
  status: "backend-contract-missing",
  supported: false,
} as const

export interface ProfileSummary {
  avatarUrl: string
  displayName: string
  email: string
  initials: string
  profileStateLabel: string
  riskLabel: string
  riskLevel: RiskLevel
  userState: string
}

function isRiskLevel(value: unknown): value is RiskLevel {
  return value === "low" || value === "medium" || value === "high"
}

export function mapProfileDto(dto: ProfileDto | null | undefined): Profile | null {
  if (!dto || typeof dto !== "object") return null

  const fullName = dto.full_name ?? dto.fullName ?? ""
  const avatarUrl = dto.avatar_url ?? dto.avatarUrl ?? ""
  const riskLevel = dto.risk_level ?? dto.riskLevel
  const investmentGoal = dto.investment_goal ?? dto.investmentGoal
  const onboardingCompleted = dto.onboarding_completed ?? dto.onboardingCompleted
  const userState = dto.user_state ?? dto.userState
  const updatedAt = dto.updated_at ?? dto.updatedAt

  if (
    !dto.id &&
    !dto.email &&
    !fullName &&
    !avatarUrl &&
    !riskLevel &&
    !investmentGoal &&
    onboardingCompleted === undefined &&
    !userState &&
    !updatedAt
  ) {
    return null
  }

  return {
    id: dto.id,
    email: dto.email,
    fullName,
    avatarUrl,
    riskLevel: isRiskLevel(riskLevel) ? riskLevel : "medium",
    investmentGoal,
    onboardingCompleted,
    userState,
    updatedAt,
  }
}

export function mapProfileErrorStatus(error: NormalizedApiError | Error): ProtectedWorkflowStatus {
  return statusFromError(error)
}

export function isProfileMissingError(error: unknown) {
  const candidate = error as Partial<NormalizedApiError> | null
  return Boolean(candidate && candidate.code === "not_found" && candidate.status === 404)
}

function isSupportedAvatarUrl(value: string | null | undefined): value is string {
  if (!value) return false
  return (
    value.startsWith("http://") ||
    value.startsWith("https://") ||
    value.startsWith("data:image/")
  )
}

function initialsFromName(name: string) {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)

  if (parts.length === 0) return "TC"
  return parts.map((part) => part[0]?.toUpperCase()).join("")
}

function riskLabelFromLevel(level: RiskLevel) {
  if (level === "low") return "Low risk"
  if (level === "high") return "High risk"
  return "Medium risk"
}

function profileStateLabelFromState(value: unknown) {
  if (!value) return "Profile available"
  let stateStr = ""
  if (typeof value === "string") {
    stateStr = value
  } else if (typeof value === "object" && value !== null) {
    const dict = value as Record<string, unknown>
    if (typeof dict.status === "string") {
      stateStr = dict.status
    } else if (typeof dict.state === "string") {
      stateStr = dict.state
    } else if (typeof dict.value === "string") {
      stateStr = dict.value
    } else {
      return "Profile available"
    }
  } else {
    return "Profile available"
  }

  const normalized = stateStr.trim().toLowerCase()
  if (!normalized) return "Profile available"
  return `Profile ${normalized.replace(/[_-]+/g, " ")}`
}

export function createProfileSummary(
  profile: Profile | null | undefined,
  authUser: AuthUser | null | undefined,
): ProfileSummary {
  const displayName = profile?.fullName || authUser?.fullName || "TradingClaw trader"
  const email = profile?.email || authUser?.email || "Email unavailable"
  const riskLevel = profile?.riskLevel || authUser?.riskLevel || "medium"
  const userState = profile?.userState || "available"
  const avatarUrl = profile?.avatarUrl || authUser?.avatarUrl || ""

  return {
    avatarUrl,
    displayName,
    email,
    initials: initialsFromName(displayName),
    profileStateLabel: profileStateLabelFromState(userState),
    riskLabel: riskLabelFromLevel(riskLevel),
    riskLevel,
    userState,
  }
}

export async function getProfile() {
  const dto = await api.get<ProfileDto>(API_ENDPOINTS.profile)
  return mapProfileDto(dto)
}

export async function updateProfile(input: ProfileFormValues) {
  const dto = await api.patch<ProfileDto>(API_ENDPOINTS.profile, {
    full_name: input.fullName,
    avatar_url: input.avatarUrl,
    risk_level: input.riskLevel,
  })
  const profile = mapProfileDto(dto)
  if (!profile) {
    throw new Error("Profile update returned no profile data.")
  }
  return profile
}

export async function createProfile(input: ProfileCreateInput) {
  const payload: Record<string, unknown> = {
    full_name: input.fullName,
    risk_level: input.riskLevel,
    investment_goal: input.investmentGoal,
    onboarding_completed: true,
    user_state: "active",
  }

  if (input.email) payload.email = input.email
  if (isSupportedAvatarUrl(input.avatarUrl)) payload.avatar_url = input.avatarUrl

  const dto = await api.post<ProfileDto>(API_ENDPOINTS.profile, payload)
  const profile = mapProfileDto(dto)
  if (!profile) {
    throw new Error("Profile creation returned no profile data.")
  }
  return profile
}
