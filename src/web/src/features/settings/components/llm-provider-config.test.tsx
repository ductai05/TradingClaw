import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react"
import { afterEach } from "vitest"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"

import { LLMProviderConfig } from "./llm-provider-config"

afterEach(() => cleanup())

describe("LLMProviderConfig", () => {
  it("updates provider-specific models and saves without exposing the raw key", async () => {
    const user = userEvent.setup()
    const onSave = vi.fn().mockResolvedValue({ provider: "anthropic", status: "unsupported" })

    render(<LLMProviderConfig onSave={onSave} />)

    expect(screen.getByRole("heading", { name: /provider configuration/i })).toBeDefined()

    await user.selectOptions(screen.getByLabelText(/provider/i), "anthropic")

    expect((screen.getByLabelText(/model/i) as HTMLSelectElement).value).toBe("claude-3-5-sonnet")

    const apiKey = screen.getByLabelText(/api key/i)
    expect(apiKey.getAttribute("type")).toBe("password")

    await user.type(apiKey, "credential-placeholder")
    fireEvent.change(screen.getByLabelText(/max tokens/i), { target: { value: "2048" } })
    fireEvent.change(screen.getByLabelText(/temperature/i), { target: { value: "0.8" } })
    await user.click(screen.getByRole("button", { name: /save/i }))

    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1))
    expect(onSave).toHaveBeenCalledWith(
      expect.objectContaining({
        apiKey: "credential-placeholder",
        maxTokens: 2048,
        model: "claude-3-5-sonnet",
        provider: "anthropic",
        temperature: 0.8,
      }),
    )
    expect((apiKey as HTMLInputElement).value).toBe("")
    expect(screen.queryByText("credential-placeholder")).toBeNull()
    expect(await screen.findByText(/backend credential gap/i)).toBeDefined()
  })

  it("marks test connection as unavailable when no backend endpoint exists", () => {
    render(<LLMProviderConfig />)

    expect((screen.getByRole("button", { name: /test connection/i }) as HTMLButtonElement).disabled).toBe(true)
    expect(screen.getByText(/connection testing requires a future backend endpoint/i)).toBeDefined()
  })
})
