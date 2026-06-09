import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react"
import { afterEach } from "vitest"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"

import { LLM_PROVIDER_BACKEND_CONTRACT } from "../llm-api"
import { LLMProviderConfig } from "./llm-provider-config"

afterEach(() => {
  cleanup()
  localStorage.clear()
  sessionStorage.clear()
  vi.restoreAllMocks()
})

describe("LLMProviderConfig", () => {
  it("renders OpenAI-compatible provider fields and backend contract gap state", () => {
    render(<LLMProviderConfig />)

    expect(screen.getByRole("heading", { name: /provider configuration/i })).toBeDefined()
    expect(screen.getByLabelText(/provider display name/i)).toBeDefined()
    expect(screen.getByLabelText(/api type/i)).toBeDefined()
    expect((screen.getByLabelText(/api type/i) as HTMLInputElement).value).toBe("OpenAI-compatible")
    expect(screen.getByLabelText(/base url/i)).toBeDefined()
    expect(screen.getByLabelText(/api key/i).getAttribute("type")).toBe("password")
    expect(screen.getByLabelText(/model id/i)).toBeDefined()
    expect(screen.getByLabelText(/max tokens/i)).toBeDefined()
    expect(screen.getByLabelText(/temperature/i)).toBeDefined()
    expect(screen.getByText(/api key is sensitive/i)).toBeDefined()
    expect(screen.getByText(/provider must be openai-compatible/i)).toBeDefined()
    expect(screen.getByText(/backend contract unavailable/i)).toBeDefined()
    expect((screen.getByRole("button", { name: /test connection/i }) as HTMLButtonElement).disabled).toBe(true)
  })

  it("validates required fields before saving provider configuration", async () => {
    const user = userEvent.setup()
    const onSave = vi.fn()

    render(<LLMProviderConfig onSave={onSave} />)

    await user.clear(screen.getByLabelText(/provider display name/i))
    fireEvent.change(screen.getByLabelText(/base url/i), { target: { value: "not-a-url" } })
    await user.clear(screen.getByLabelText(/api key/i))
    await user.clear(screen.getByLabelText(/model id/i))
    fireEvent.change(screen.getByLabelText(/max tokens/i), { target: { value: "0" } })
    fireEvent.change(screen.getByLabelText(/temperature/i), { target: { value: "3" } })
    await user.click(screen.getByRole("button", { name: /save provider/i }))

    expect(onSave).not.toHaveBeenCalled()
    expect(await screen.findByText(/provider display name is required/i)).toBeDefined()
    expect(screen.getByText(/enter a valid http or https base url/i)).toBeDefined()
    expect(screen.getByText(/api key is required/i)).toBeDefined()
    expect(screen.getByText(/model id is required/i)).toBeDefined()
    expect(screen.getByText(/max tokens must be between 1 and 200000/i)).toBeDefined()
    expect(screen.getByText(/temperature must be between 0 and 2/i)).toBeDefined()
    expect(screen.getByText(/invalid configuration/i)).toBeDefined()
  })

  it("saves only sanitized provider metadata and clears the API key field", async () => {
    const user = userEvent.setup()
    const storageSpy = vi.spyOn(Storage.prototype, "setItem")
    const onSave = vi.fn().mockResolvedValue({
      message: "Backend provider configuration contract is not available.",
      status: "backend-contract-unavailable",
    })

    render(<LLMProviderConfig onSave={onSave} />)

    await user.clear(screen.getByLabelText(/provider display name/i))
    await user.type(screen.getByLabelText(/provider display name/i), "Desk assistant")
    fireEvent.change(screen.getByLabelText(/base url/i), { target: { value: "https://provider.example/v1" } })
    await user.clear(screen.getByLabelText(/api key/i))
    await user.type(screen.getByLabelText(/api key/i), "phase-b2-placeholder-key")
    await user.clear(screen.getByLabelText(/model id/i))
    await user.type(screen.getByLabelText(/model id/i), "tc-model/v1")
    fireEvent.change(screen.getByLabelText(/max tokens/i), { target: { value: "2048" } })
    fireEvent.change(screen.getByLabelText(/temperature/i), { target: { value: "0.8" } })
    await user.click(screen.getByRole("button", { name: /save provider/i }))

    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1))
    expect(onSave).toHaveBeenCalledWith(
      {
        apiType: "openai-compatible",
        baseUrl: "https://provider.example/v1",
        displayName: "Desk assistant",
        maxTokens: 2048,
        modelId: "tc-model/v1",
        temperature: 0.8,
      },
    )
    expect((screen.getByLabelText(/api key/i) as HTMLInputElement).value).toBe("")
    expect(screen.queryByText("phase-b2-placeholder-key")).toBeNull()
    expect(JSON.stringify(localStorage)).not.toContain("phase-b2-placeholder-key")
    expect(JSON.stringify(sessionStorage)).not.toContain("phase-b2-placeholder-key")
    expect(storageSpy).not.toHaveBeenCalledWith(expect.any(String), expect.stringContaining("phase-b2-placeholder-key"))
    expect(await screen.findByText(/backend provider configuration contract is not available/i)).toBeDefined()
  })

  it("supports testing states when a backend test contract is available", async () => {
    const user = userEvent.setup()
    const onTestConnection = vi
      .fn()
      .mockResolvedValueOnce({
        message: "Provider responded successfully.",
        status: "connected",
      })
      .mockResolvedValueOnce({
        message: "Provider rejected the supplied key.",
        status: "invalid",
      })

    render(
      <LLMProviderConfig
        backendContract={{
          ...LLM_PROVIDER_BACKEND_CONTRACT,
          message: "Backend provider testing is available.",
          supported: true,
          testConnectionSupported: true,
        }}
        onTestConnection={onTestConnection}
      />,
    )

    fireEvent.change(screen.getByLabelText(/base url/i), { target: { value: "https://provider.example/v1" } })
    await user.clear(screen.getByLabelText(/api key/i))
    await user.type(screen.getByLabelText(/api key/i), "phase-b2-placeholder-key")
    await user.clear(screen.getByLabelText(/model id/i))
    await user.type(screen.getByLabelText(/model id/i), "tc-model/v1")

    const testButton = screen.getByRole("button", { name: /test connection/i })
    expect((testButton as HTMLButtonElement).disabled).toBe(false)

    await user.click(testButton)
    expect(await screen.findByText(/provider responded successfully/i)).toBeDefined()

    await user.click(testButton)
    expect(await screen.findByText(/provider rejected the supplied key/i)).toBeDefined()
    expect(onTestConnection).toHaveBeenCalledTimes(2)
  })
})
