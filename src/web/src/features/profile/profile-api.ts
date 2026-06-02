import { api } from "@/lib/api-client"
import { API_ENDPOINTS, type ProfileDto, type RiskLevel } from "@/lib/api-contracts"
import type { NormalizedApiError } from "@/lib/api-errors"
import { statusFromError, type ProtectedWorkflowStatus } from "@/lib/protected-workflow-state"
import type { ProfileFormValues } from "@/features/settings/types"

export interface Profile {
  id?: string
  email?: string
  fullName: string
  avatarUrl: string
  riskLevel: RiskLevel
  updatedAt?: string
}

function isRiskLevel(value: unknown): value is RiskLevel {
  return value === "low" || value === "medium" || value === "high"
}

export function mapProfileDto(dto: ProfileDto | null | undefined): Profile | null {
  if (!dto || typeof dto !== "object") return null

  const fullName = dto.full_name ?? dto.fullName ?? ""
  const avatarUrl = dto.avatar_url ?? dto.avatarUrl ?? ""
  const riskLevel = dto.risk_level ?? dto.riskLevel
  const updatedAt = dto.updated_at ?? dto.updatedAt

  if (!dto.id && !dto.email && !fullName && !avatarUrl && !riskLevel && !updatedAt) return null

  return {
    id: dto.id,
    email: dto.email,
    fullName,
    avatarUrl,
    riskLevel: isRiskLevel(riskLevel) ? riskLevel : "medium",
    updatedAt,
  }
}

export function mapProfileErrorStatus(error: NormalizedApiError | Error): ProtectedWorkflowStatus {
  return statusFromError(error)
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
