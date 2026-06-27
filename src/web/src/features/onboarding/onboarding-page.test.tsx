import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { MemoryRouter, Route, Routes } from "react-router-dom"

import { API_ENDPOINTS } from "@/lib/api-contracts"
import { NormalizedApiError } from "@/lib/api-errors"
import { installApiMock, restoreApiMock } from "@/test/api-test-utils"
import OnboardingPage from "./onboarding-page"

function createClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  })
}

function renderOnboarding() {
  return render(
    <QueryClientProvider client={createClient()}>
      <MemoryRouter initialEntries={["/onboarding"]}>
        <Routes>
          <Route path="/" element={<div>dashboard screen</div>} />
          <Route path="/onboarding" element={<OnboardingPage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

async function completeRequiredSteps(user = userEvent.setup()) {
  await user.type(screen.getByLabelText(/full name/i), "Ada Lovelace")
  await user.click(screen.getByRole("button", { name: /continue/i }))
  await user.click(screen.getByRole("button", { name: /^skip$/i }))
  await user.click(screen.getByRole("button", { name: /balanced/i }))
  await user.click(screen.getByRole("button", { name: /continue/i }))
  await user.type(screen.getByLabelText(/investment goal/i), "Build a balanced long-term portfolio")
  await user.click(screen.getByRole("button", { name: /continue/i }))
  await user.type(screen.getByLabelText(/api key/i), "mock-api-key-value")
  await user.type(screen.getByLabelText(/secret key/i), "mock-secret-key-value")
  await user.click(screen.getByRole("button", { name: /continue/i }))
}

describe("OnboardingPage", () => {
  beforeEach(() => {
    restoreApiMock()
    vi.clearAllMocks()
  })

  afterEach(() => {
    cleanup()
    restoreApiMock()
  })

  it("validates required fields before allowing progress", async () => {
    const user = userEvent.setup()
    renderOnboarding()

    expect(screen.getByText("Step 1 of 6")).toBeDefined()
    await user.click(screen.getByRole("button", { name: /continue/i }))

    expect(await screen.findByText("Enter your full name to continue.")).toBeDefined()
    expect(document.activeElement).toBe(screen.getByLabelText(/full name/i))
  })

  it("previews an accepted avatar image and allows skipping avatar", async () => {
    const user = userEvent.setup()
    renderOnboarding()

    await user.type(screen.getByLabelText(/full name/i), "Ada Lovelace")
    await user.click(screen.getByRole("button", { name: /continue/i }))

    const file = new File(["avatar"], "avatar.png", { type: "image/png" })
    await user.upload(screen.getByLabelText(/choose avatar/i), file)

    expect(await screen.findByAltText("Avatar preview")).toBeDefined()
    expect(screen.getByRole("button", { name: /continue/i }).hasAttribute("disabled")).toBe(false)
  })

  it("creates the profile only from the review step and redirects to dashboard", async () => {
    const user = userEvent.setup()
    const seenPayloads: unknown[] = []
    installApiMock((config) => {
      if (config.method === "post" && config.url === API_ENDPOINTS.profile) {
        seenPayloads.push(JSON.parse(String(config.data)))
        return {
          id: "profile-created",
          email: "ada@example.com",
          full_name: "Ada Lovelace",
          avatar_url: null,
          risk_level: "medium",
          investment_goal: "Build a balanced long-term portfolio",
          onboarding_completed: true,
          user_state: "active",
        }
      }
      if (config.method === "put" && String(config.url).includes("/credentials/binance_testnet")) {
        return {
          id: "cred-binance-testnet",
          exchange_name: "binance_testnet",
          key_label: "Binance Testnet API credential",
          masked_value: "bnt_****_9K2A",
          enabled: true,
          connection_status: "connected",
        }
      }
      return {}
    })

    renderOnboarding()
    await completeRequiredSteps(user)

    expect(screen.getByText("Review & Confirm")).toBeDefined()
    expect(screen.getByText("Balanced")).toBeDefined()
    expect(seenPayloads).toHaveLength(0)

    await user.click(screen.getByRole("button", { name: /create profile/i }))

    await waitFor(() => expect(screen.getByText("dashboard screen")).toBeDefined())
    expect(seenPayloads).toEqual([
      {
        full_name: "Ada Lovelace",
        risk_level: "medium",
        investment_goal: "Build a balanced long-term portfolio",
        onboarding_completed: true,
        user_state: "active",
      },
    ])
  })

  it("preserves entered data and exposes retry after profile creation fails", async () => {
    const user = userEvent.setup()
    let attempts = 0
    installApiMock((config) => {
      if (config.method === "post" && config.url === API_ENDPOINTS.profile) {
        attempts += 1
        if (attempts === 1) {
          throw new NormalizedApiError({
            code: "server_error",
            message: "Profile service unavailable.",
            retryable: true,
            status: 503,
          })
        }
        return {
          id: "profile-created",
          full_name: "Ada Lovelace",
          risk_level: "medium",
          investment_goal: "Build a balanced long-term portfolio",
          onboarding_completed: true,
          user_state: "active",
        }
      }
      if (config.method === "put" && String(config.url).includes("/credentials/binance_testnet")) {
        return {
          id: "cred-binance-testnet",
          exchange_name: "binance_testnet",
          key_label: "Binance Testnet API credential",
          masked_value: "bnt_****_9K2A",
          enabled: true,
          connection_status: "connected",
        }
      }
      return {}
    })

    renderOnboarding()
    await completeRequiredSteps(user)
    await user.click(screen.getByRole("button", { name: /create profile/i }))

    expect(await screen.findByText("Profile creation failed")).toBeDefined()
    expect(screen.getByText("Ada Lovelace")).toBeDefined()

    await user.click(screen.getByRole("button", { name: /retry submit/i }))
    await waitFor(() => expect(screen.getByText("dashboard screen")).toBeDefined())
    expect(attempts).toBe(2)
  })

  it("rejects unsupported avatar files with clear feedback", async () => {
    const user = userEvent.setup()
    renderOnboarding()

    await user.type(screen.getByLabelText(/full name/i), "Ada Lovelace")
    await user.click(screen.getByRole("button", { name: /continue/i }))

    const file = new File(["text"], "notes.txt", { type: "text/plain" })
    fireEvent.change(screen.getByLabelText(/choose avatar/i), {
      target: { files: [file] },
    })

    expect(await screen.findByText("Choose a PNG, JPG, or WebP image.")).toBeDefined()
  })

  it("allows skipping the credential configuration and shows Not Configured in review", async () => {
    const user = userEvent.setup()
    renderOnboarding()

    // Complete welcome
    await user.type(screen.getByLabelText(/full name/i), "Ada Lovelace")
    await user.click(screen.getByRole("button", { name: /continue/i }))
    // Skip avatar
    await user.click(screen.getByRole("button", { name: /^skip$/i }))
    // Select risk level
    await user.click(screen.getByRole("button", { name: /balanced/i }))
    await user.click(screen.getByRole("button", { name: /continue/i }))
    // Complete investment goal
    await user.type(screen.getByLabelText(/investment goal/i), "Build a balanced long-term portfolio")
    await user.click(screen.getByRole("button", { name: /continue/i }))

    // Now at step 4 (Credential). Check that button is Skip because inputs are empty
    const skipBtn = screen.getByRole("button", { name: /^skip$/i })
    expect(skipBtn).toBeDefined()

    // Click Skip
    await user.click(skipBtn)

    // Should transition to Review step and show "Not Configured" for both skipped fields
    expect(screen.getByText("Review & Confirm")).toBeDefined()
    expect(screen.getAllByText("Not Configured")).toHaveLength(2) // Avatar and Binance Testnet Key
  })

  it("shows Key Label in review when credentials are fully configured", async () => {
    const user = userEvent.setup()
    renderOnboarding()

    // Complete welcome
    await user.type(screen.getByLabelText(/full name/i), "Ada Lovelace")
    await user.click(screen.getByRole("button", { name: /continue/i }))
    // Skip avatar
    await user.click(screen.getByRole("button", { name: /^skip$/i }))
    // Select risk level
    await user.click(screen.getByRole("button", { name: /balanced/i }))
    await user.click(screen.getByRole("button", { name: /continue/i }))
    // Complete investment goal
    await user.type(screen.getByLabelText(/investment goal/i), "Build a balanced long-term portfolio")
    await user.click(screen.getByRole("button", { name: /continue/i }))

    // Type API key and Secret key
    await user.type(screen.getByLabelText(/api key/i), "my-api-key")
    await user.type(screen.getByLabelText(/secret key/i), "my-secret-key")
    // Type a custom key label
    await user.type(screen.getByLabelText(/key label/i), "My custom label")

    // The button should say "Continue"
    const continueBtn = screen.getByRole("button", { name: /continue/i })
    expect(continueBtn).toBeDefined()

    // Click Continue
    await user.click(continueBtn)

    // Should transition to Review step and show the custom label
    expect(screen.getByText("Review & Confirm")).toBeDefined()
    expect(screen.getByText("My custom label")).toBeDefined()
    expect(screen.getByText("Not Configured")).toBeDefined() // Just Avatar is Not Configured
  })

  it("shows Skip button for incomplete credentials and shows Not Configured after skipping", async () => {
    const user = userEvent.setup()
    renderOnboarding()

    // Complete welcome
    await user.type(screen.getByLabelText(/full name/i), "Ada Lovelace")
    await user.click(screen.getByRole("button", { name: /continue/i }))
    // Skip avatar
    await user.click(screen.getByRole("button", { name: /^skip$/i }))
    // Select risk level
    await user.click(screen.getByRole("button", { name: /balanced/i }))
    await user.click(screen.getByRole("button", { name: /continue/i }))
    // Complete investment goal
    await user.type(screen.getByLabelText(/investment goal/i), "Build a balanced long-term portfolio")
    await user.click(screen.getByRole("button", { name: /continue/i }))

    // Type only API key, leave Secret key empty
    await user.type(screen.getByLabelText(/api key/i), "partial-api-key")
    
    // The button should still say "Skip"
    const skipBtn = screen.getByRole("button", { name: /^skip$/i })
    expect(skipBtn).toBeDefined()

    // Click Skip
    await user.click(skipBtn)

    // Should transition to Review step and show Not Configured for Binance Testnet Key
    expect(screen.getByText("Review & Confirm")).toBeDefined()
    expect(screen.getAllByText("Not Configured")).toHaveLength(2) // Avatar and Binance Testnet Key
  })
})
