import { describe, expect, it } from "vitest"

import {
  LLM_PROVIDERS,
  getModelsForProvider,
  getUtilizationTone,
  isLLMProviderCredentialSupported,
  mockLLMUsageLogs,
  mockLLMUsageSummary,
  saveLLMProviderCredential,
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

  it("provides mock usage data without prompt text or secrets", () => {
    expect(mockLLMUsageSummary.source).toBe("mock")
    expect(mockLLMUsageSummary.totalSpentUsd).toBeGreaterThan(0)
    expect(mockLLMUsageLogs.length).toBeGreaterThan(0)
    expect(JSON.stringify(mockLLMUsageLogs)).not.toMatch(/sk-|api_key|prompt text/i)
  })
})
