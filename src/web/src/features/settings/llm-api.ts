export type LLMProviderId = "openai" | "anthropic" | "google" | "groq" | "ollama"
export type LLMUsageSource = "mock" | "empty" | "real"
export type UtilizationTone = "green" | "yellow" | "red"
export type OpenAICompatibleApiType = "openai-compatible"
export type LLMProviderConnectionStatus =
  | "unsaved"
  | "saved"
  | "testing"
  | "connected"
  | "invalid"
  | "error"
  | "backend-contract-unavailable"

export interface LLMProvider {
  id: LLMProviderId
  label: string
  models: string[]
}

export interface LLMProviderCredentialInput {
  apiKey: string
  keyLabel?: string
  provider: LLMProviderId
}

export interface LLMProviderCredentialSaveResult {
  attemptedEndpoint: string
  message: string
  provider: LLMProviderId
  status: "saved" | "unsupported" | "error"
}

export interface LLMProviderLegacyConfigValues extends LLMProviderCredentialInput {
  maxTokens: number
  model: string
  temperature: number
}

export interface LLMProviderBackendContract {
  message: string
  requiredEndpoints: string[]
  supported: boolean
  testConnectionSupported: boolean
}

export interface LLMProviderConfigDraft {
  apiKey: string
  apiType: OpenAICompatibleApiType
  baseUrl: string
  displayName: string
  maxTokens: number
  modelId: string
  temperature: number
}

export type LLMProviderSafeConfigPayload = Omit<LLMProviderConfigDraft, "apiKey">
export type LLMProviderConfigValues = LLMProviderConfigDraft

export type LLMProviderValidationErrors = Partial<Record<keyof LLMProviderConfigDraft, string>>

export interface LLMProviderValidationResult {
  errors: LLMProviderValidationErrors
  valid: boolean
}

export interface LLMProviderConfigurationResult {
  attemptedEndpoint?: string
  message: string
  safeConfig?: LLMProviderSafeConfigPayload
  status: LLMProviderConnectionStatus
}

export type LLMLimitType = "hour" | "day" | "month" | "year" | "unlimited"

export interface LLMUsageLimit {
  budgetUsd: number
  hardLimitPercent: number
  limitType: LLMLimitType
  softLimitPercent: number
}

export interface LLMUsageSummary {
  budgetUtilizationPercent: number
  remainingBudgetUsd: number
  source: LLMUsageSource
  totalRequests: number
  totalSpentUsd: number
  totalTokens: number
}

export interface LLMUsageLogEntry {
  agent: string
  completionTokens: number
  costUsd: number
  model: string
  promptTokens: number
  requestId: string
  timestamp: string
  totalTokens: number
}

export const LLM_PROVIDERS: LLMProvider[] = [
  {
    id: "openai",
    label: "OpenAI",
    models: ["gpt-4o-mini", "gpt-4o", "o3-mini"],
  },
  {
    id: "anthropic",
    label: "Anthropic",
    models: ["claude-3-5-sonnet", "claude-3-5-haiku", "claude-3-opus"],
  },
  {
    id: "google",
    label: "Google AI",
    models: ["gemini-1.5-pro", "gemini-1.5-flash", "gemini-2.0-flash"],
  },
  {
    id: "groq",
    label: "Groq",
    models: ["llama-3.3-70b-versatile", "mixtral-8x7b", "gemma2-9b-it"],
  },
  {
    id: "ollama",
    label: "Local / Ollama",
    models: ["llama3.1", "mistral", "qwen2.5"],
  },
]

const BACKEND_CREDENTIAL_PROVIDER_NAMES = new Set(["binance", "binance_testnet"])

export const OPENAI_COMPATIBLE_API_TYPE: OpenAICompatibleApiType = "openai-compatible"

export const LLM_PROVIDER_BACKEND_CONTRACT: LLMProviderBackendContract = {
  message: "Backend contract unavailable. Provider keys are not persisted and connection testing is disabled.",
  requiredEndpoints: ["GET /api/v1/llm/providers", "POST /api/v1/llm/providers", "POST /api/v1/llm/providers/test"],
  supported: false,
  testConnectionSupported: false,
}

export const defaultLLMUsageLimit: LLMUsageLimit = {
  budgetUsd: 200,
  hardLimitPercent: 95,
  limitType: "month",
  softLimitPercent: 75,
}

export const mockLLMUsageSummary: LLMUsageSummary = {
  budgetUtilizationPercent: 61,
  remainingBudgetUsd: 78,
  source: "mock",
  totalRequests: 184,
  totalSpentUsd: 122,
  totalTokens: 824_500,
}

export const emptyLLMUsageSummary: LLMUsageSummary = {
  budgetUtilizationPercent: 0,
  remainingBudgetUsd: 0,
  source: "empty",
  totalRequests: 0,
  totalSpentUsd: 0,
  totalTokens: 0,
}

export const mockLLMUsageLogs: LLMUsageLogEntry[] = [
  {
    agent: "Tutor",
    completionTokens: 540,
    costUsd: 0.18,
    model: "gpt-4o-mini",
    promptTokens: 820,
    requestId: "llm_req_1003",
    timestamp: "2026-06-03 09:42",
    totalTokens: 1360,
  },
  {
    agent: "Monitor",
    completionTokens: 290,
    costUsd: 0.09,
    model: "claude-3-5-haiku",
    promptTokens: 610,
    requestId: "llm_req_1002",
    timestamp: "2026-06-03 08:18",
    totalTokens: 900,
  },
  {
    agent: "Insight",
    completionTokens: 760,
    costUsd: 0.31,
    model: "llama-3.3-70b-versatile",
    promptTokens: 1240,
    requestId: "llm_req_1001",
    timestamp: "2026-06-02 22:07",
    totalTokens: 2000,
  },
]

export function getProvider(providerId: LLMProviderId) {
  return LLM_PROVIDERS.find((provider) => provider.id === providerId) ?? LLM_PROVIDERS[0]
}

export function getModelsForProvider(providerId: LLMProviderId) {
  return getProvider(providerId).models
}

export function getUtilizationTone(value: number): UtilizationTone {
  if (value > 90) return "red"
  if (value >= 70) return "yellow"
  return "green"
}

export function isLLMProviderCredentialSupported(provider: LLMProviderId) {
  return BACKEND_CREDENTIAL_PROVIDER_NAMES.has(provider)
}

export function llmCredentialEndpoint(provider: LLMProviderId) {
  return `/credentials/${encodeURIComponent(provider)}`
}

export function validateOpenAICompatibleProviderConfig(
  input: LLMProviderConfigDraft,
): LLMProviderValidationResult {
  const errors: LLMProviderValidationErrors = {}

  if (!input.displayName.trim()) {
    errors.displayName = "Provider display name is required."
  } else if (input.displayName.trim().length > 80) {
    errors.displayName = "Provider display name must be 80 characters or fewer."
  }

  if (input.apiType !== OPENAI_COMPATIBLE_API_TYPE) {
    errors.apiType = "API type must be OpenAI-compatible."
  }

  try {
    const parsed = new URL(input.baseUrl.trim())
    if (!["http:", "https:"].includes(parsed.protocol) || !parsed.hostname) {
      errors.baseUrl = "Enter a valid HTTP or HTTPS base URL."
    }
  } catch {
    errors.baseUrl = "Enter a valid HTTP or HTTPS base URL."
  }

  if (!input.apiKey.trim()) {
    errors.apiKey = "API key is required for backend-side provider setup."
  }

  if (!input.modelId.trim()) {
    errors.modelId = "Model id is required."
  } else if (input.modelId.trim().length > 120) {
    errors.modelId = "Model id must be 120 characters or fewer."
  }

  if (!Number.isInteger(input.maxTokens) || input.maxTokens < 1 || input.maxTokens > 200_000) {
    errors.maxTokens = "Max tokens must be between 1 and 200000."
  }

  if (!Number.isFinite(input.temperature) || input.temperature < 0 || input.temperature > 2) {
    errors.temperature = "Temperature must be between 0 and 2."
  }

  return {
    errors,
    valid: Object.keys(errors).length === 0,
  }
}

export function toSafeProviderConfigPayload(input: LLMProviderConfigDraft): LLMProviderSafeConfigPayload {
  return {
    apiType: input.apiType,
    baseUrl: input.baseUrl.trim(),
    displayName: input.displayName.trim(),
    maxTokens: input.maxTokens,
    modelId: input.modelId.trim(),
    temperature: input.temperature,
  }
}

export async function saveLLMProviderConfiguration(
  input: LLMProviderConfigDraft | LLMProviderSafeConfigPayload,
): Promise<LLMProviderConfigurationResult> {
  const safeConfig = "apiKey" in input ? toSafeProviderConfigPayload(input) : input

  return {
    attemptedEndpoint: "POST /api/v1/llm/providers",
    message: "Backend provider configuration contract is not available.",
    safeConfig,
    status: "backend-contract-unavailable",
  }
}

export async function testLLMProviderConnection(
  input: LLMProviderConfigDraft,
): Promise<LLMProviderConfigurationResult> {
  return {
    attemptedEndpoint: "POST /api/v1/llm/providers/test",
    message: "Backend test-connection contract is not available.",
    safeConfig: toSafeProviderConfigPayload(input),
    status: "backend-contract-unavailable",
  }
}

export async function saveLLMProviderCredential(
  input: LLMProviderCredentialInput,
): Promise<LLMProviderCredentialSaveResult> {
  const attemptedEndpoint = llmCredentialEndpoint(input.provider)

  if (!isLLMProviderCredentialSupported(input.provider)) {
    return {
      attemptedEndpoint,
      message: `${getProvider(input.provider).label} is not accepted by the current credential API.`,
      provider: input.provider,
      status: "unsupported",
    }
  }

  return {
    attemptedEndpoint,
    message: `${getProvider(input.provider).label} credential persistence is not enabled.`,
    provider: input.provider,
    status: "unsupported",
  }
}
