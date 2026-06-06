import { describe, expect, it } from "vitest"

import {
  LLM_PROVIDER_BACKEND_CONTRACT,
  LLM_PROVIDERS,
  getModelsForProvider,
  getUtilizationTone,
  isLLMProviderCredentialSupported,
  mockLLMUsageLogs,
  mockLLMUsageSummary,
  saveLLMProviderConfiguration,
  saveLLMProviderCredential,
  testLLMProviderConnection,
  toSafeProviderConfigPayload,
  validateOpenAICompatibleProviderConfig,
} from "./llm-api"

describe("llm-api", () => {
  it("defines supported providers and provider-specific models", () => {
    expect(LLM_PROVIDERS.map((provider) => provider.id)).toEqual([
      "openai",
      "anthropic",
      "google",
      "groq",
      "ollama",
    ])
    expect(getModelsForProvider("openai")).toContain("gpt-4o-mini")
    expect(getModelsForProvider("ollama")).toContain("llama3.1")
  })

  it("maps utilization levels to green, yellow, and red tones", () => {
    expect(getUtilizationTone(45)).toBe("green")
    expect(getUtilizationTone(70)).toBe("yellow")
    expect(getUtilizationTone(90)).toBe("yellow")
    expect(getUtilizationTone(91)).toBe("red")
  })

  it("treats LLM provider credential saves as unsupported by current backend validation", async () => {
    expect(isLLMProviderCredentialSupported("openai")).toBe(false)

    await expect(
      saveLLMProviderCredential({
        apiKey: "credential-placeholder",
        keyLabel: "OpenAI settings",
        provider: "openai",
      }),
    ).resolves.toMatchObject({
      provider: "openai",
      status: "unsupported",
    })
  })

  it("documents that OpenAI-compatible provider persistence needs a backend contract", () => {
    expect(LLM_PROVIDER_BACKEND_CONTRACT.supported).toBe(false)
    expect(LLM_PROVIDER_BACKEND_CONTRACT.testConnectionSupported).toBe(false)
    expect(LLM_PROVIDER_BACKEND_CONTRACT.requiredEndpoints).toContain("POST /api/v1/llm/providers")
    expect(LLM_PROVIDER_BACKEND_CONTRACT.requiredEndpoints).toContain("POST /api/v1/llm/providers/test")
  })

  it("validates OpenAI-compatible provider configuration fields", () => {
    const invalid = validateOpenAICompatibleProviderConfig({
      apiKey: "",
      apiType: "openai-compatible",
      baseUrl: "not-a-url",
      displayName: "",
      maxTokens: 0,
      modelId: "",
      temperature: 3,
    })

    expect(invalid.valid).toBe(false)
    expect(invalid.errors.displayName).toMatch(/display name/i)
    expect(invalid.errors.baseUrl).toMatch(/valid http/i)
    expect(invalid.errors.apiKey).toMatch(/api key/i)
    expect(invalid.errors.modelId).toMatch(/model id/i)
    expect(invalid.errors.maxTokens).toMatch(/between 1 and 200000/i)
    expect(invalid.errors.temperature).toMatch(/between 0 and 2/i)

    expect(
      validateOpenAICompatibleProviderConfig({
        apiKey: "phase-b2-placeholder-key",
        apiType: "openai-compatible",
        baseUrl: "https://provider.example/v1",
        displayName: "Desk assistant",
        maxTokens: 4096,
        modelId: "tc-model/v1",
        temperature: 0.4,
      }).valid,
    ).toBe(true)
  })

  it("strips API keys before creating a frontend-safe provider payload", () => {
    const safePayload = toSafeProviderConfigPayload({
      apiKey: "phase-b2-placeholder-key",
      apiType: "openai-compatible",
      baseUrl: "https://provider.example/v1",
      displayName: "Desk assistant",
      maxTokens: 4096,
      modelId: "tc-model/v1",
      temperature: 0.4,
    })

    expect(safePayload).toEqual({
      apiType: "openai-compatible",
      baseUrl: "https://provider.example/v1",
      displayName: "Desk assistant",
      maxTokens: 4096,
      modelId: "tc-model/v1",
      temperature: 0.4,
    })
    expect(JSON.stringify(safePayload)).not.toContain("phase-b2-placeholder-key")
  })

  it("returns backend-contract-unavailable states without leaking provider keys", async () => {
    const draft = {
      apiKey: "phase-b2-placeholder-key",
      apiType: "openai-compatible" as const,
      baseUrl: "https://provider.example/v1",
      displayName: "Desk assistant",
      maxTokens: 4096,
      modelId: "tc-model/v1",
      temperature: 0.4,
    }

    await expect(saveLLMProviderConfiguration(draft)).resolves.toMatchObject({
      message: expect.stringMatching(/backend provider configuration contract/i),
      status: "backend-contract-unavailable",
    })
    await expect(testLLMProviderConnection(draft)).resolves.toMatchObject({
      message: expect.stringMatching(/backend test-connection contract/i),
      status: "backend-contract-unavailable",
    })

    expect(JSON.stringify(await saveLLMProviderConfiguration(draft))).not.toContain("phase-b2-placeholder-key")
    expect(JSON.stringify(await testLLMProviderConnection(draft))).not.toContain("phase-b2-placeholder-key")
  })

  it("provides mock usage data without prompt text or secrets", () => {
    expect(mockLLMUsageSummary.source).toBe("mock")
    expect(mockLLMUsageSummary.totalSpentUsd).toBeGreaterThan(0)
    expect(mockLLMUsageLogs.length).toBeGreaterThan(0)
    expect(JSON.stringify(mockLLMUsageLogs)).not.toMatch(/sk-|api_key|prompt text/i)
  })
})
