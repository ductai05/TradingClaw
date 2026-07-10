import { api } from "@/lib/api-client"
import { API_ENDPOINTS, type CredentialDto } from "@/lib/api-contracts"
import type { NormalizedApiError } from "@/lib/api-errors"
import { statusFromError, type ProtectedWorkflowStatus } from "@/lib/protected-workflow-state"

export type CredentialStatus =
  | "unknown"
  | "connected"
  | "invalid"
  | "timeout"
  | "insufficient_permission"
  | "disabled"
  | "error"
  | "disconnected"
  | "pending"

export interface CredentialRecord {
  id: string
  exchangeName: string
  providerLabel: string
  label: string
  maskedValue: string
  status: CredentialStatus
  enabled: boolean
  lastCheckedAt?: string | null
  lastErrorCode?: string | null
  lastErrorMessage?: string | null
  capabilities: Record<string, unknown>
  permissions: string[]
  createdAt?: string
  updatedAt?: string
}

export interface RotateCredentialInput {
  apiKey: string
  exchangeName: string
  keyLabel?: string
  secretKey: string
}

const MASKED_METADATA_PLACEHOLDER = "**** **** ****"

const providerLabels: Record<string, string> = {
  binance: "Binance",
  binance_testnet: "Binance Testnet",
  coinbase: "Coinbase",
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value)
}

function stringValue(value: unknown) {
  return typeof value === "string" ? value : undefined
}

function stringArray(value: unknown) {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : []
}

function mapProviderLabel(exchangeName: string) {
  return providerLabels[exchangeName] ?? exchangeName.replace(/_/g, " ").replace(/\b\w/g, (char) => char.toUpperCase())
}

export function mapStatus(value: unknown): CredentialStatus {
  if (value === "unknown") return "unknown"
  if (value === "invalid") return "invalid"
  if (value === "timeout") return "timeout"
  if (value === "insufficient_permission") return "insufficient_permission"
  if (value === "disabled") return "disabled"
  if (value === "connected" || value === "ready" || value === "active") return "connected"
  if (value === "disconnected" || value === "missing") {
    return "disconnected"
  }
  if (value === "pending" || value === "rotating" || value === "verifying") return "pending"
  if (value === "error" || value === "failed") return "error"
  return "unknown"
}

function metadataString(metadata: Record<string, unknown> | undefined, keys: string[]) {
  if (!metadata) return undefined
  for (const key of keys) {
    const value = metadata[key]
    if (typeof value === "string" && value.trim()) return value
  }
  return undefined
}

function metadataPermissions(metadata: Record<string, unknown> | undefined) {
  if (!metadata) return []
  return stringArray(metadata.permissions ?? metadata.scopes)
}

export function credentialEndpoint(exchangeName: string) {
  return `${API_ENDPOINTS.credentials}/${encodeURIComponent(exchangeName)}`
}

export function mapCredentialDto(dto: CredentialDto | Record<string, unknown>): CredentialRecord {
  const metadata = isRecord(dto.metadata) ? dto.metadata : undefined
  const exchangeName =
    stringValue(dto.exchange_name) ??
    stringValue(dto.exchange) ??
    stringValue(dto.provider) ??
    "unknown"
  const providerLabel = mapProviderLabel(exchangeName)
  const label =
    stringValue(dto.key_label) ??
    stringValue(dto.label) ??
    metadataString(metadata, ["key_label", "label"]) ??
    `${providerLabel} API credential`
  const maskedValue =
    stringValue(dto.masked_value) ??
    stringValue(dto.maskedValue) ??
    metadataString(metadata, ["masked_value", "maskedValue", "masked_api_key", "maskedApiKey"]) ??
    MASKED_METADATA_PLACEHOLDER

  const status = mapStatus(dto.connection_status ?? dto.connectionStatus ?? dto.status ?? metadata?.status)

  return {
    id: stringValue(dto.id) ?? exchangeName,
    exchangeName,
    providerLabel,
    label,
    maskedValue,
    status,
    enabled: dto.enabled === false ? false : status !== "disabled",
    lastCheckedAt:
      stringValue(dto.last_checked_at) ??
      stringValue(dto.lastCheckedAt) ??
      metadataString(metadata, ["last_checked_at", "lastCheckedAt"]),
    lastErrorCode:
      stringValue(dto.last_error_code) ??
      stringValue(dto.lastErrorCode) ??
      metadataString(metadata, ["last_error_code", "lastErrorCode"]),
    lastErrorMessage:
      stringValue(dto.last_error_message) ??
      stringValue(dto.lastErrorMessage) ??
      metadataString(metadata, ["last_error_message", "lastErrorMessage"]),
    capabilities: isRecord(dto.capabilities) ? dto.capabilities : {},
    permissions: stringArray(dto.permissions).concat(metadataPermissions(metadata)),
    createdAt: stringValue(dto.created_at) ?? stringValue(dto.createdAt),
    updatedAt: stringValue(dto.updated_at) ?? stringValue(dto.updatedAt),
  }
}

export function mapCredentialErrorStatus(
  error: NormalizedApiError | Error,
): ProtectedWorkflowStatus {
  return statusFromError(error)
}

export async function listCredentials() {
  const dto = await api.get<CredentialDto[]>(API_ENDPOINTS.credentials)
  return Array.isArray(dto) ? dto.map(mapCredentialDto) : []
}

export async function rotateCredential(input: RotateCredentialInput) {
  const dto = await api.put<CredentialDto>(credentialEndpoint(input.exchangeName), {
    api_key: input.apiKey,
    secret_key: input.secretKey,
    key_label: input.keyLabel,
  })
  return mapCredentialDto(dto)
}

export async function deleteCredential(exchangeName: string) {
  await api.delete<void>(credentialEndpoint(exchangeName))
}

export async function validateCredential(exchangeName: string): Promise<unknown> {
  return api.post<unknown>(`${credentialEndpoint(exchangeName)}/validate`, {
    capability: "account_balance",
  })
}
