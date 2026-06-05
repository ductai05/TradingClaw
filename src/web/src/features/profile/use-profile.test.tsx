import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { cleanup, render, screen, waitFor } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it } from "vitest"

import { API_ENDPOINTS } from "@/lib/api-contracts"
import { NormalizedApiError } from "@/lib/api-errors"
import { installApiMock, restoreApiMock } from "@/test/api-test-utils"
import { PROFILE_QUERY_KEY, useCreateProfile, useProfile } from "./use-profile"

function createTestClient() {
  return new QueryClient({
    defaultOptions: {
      mutations: { retry: false },
      queries: { retry: false },
    },
  })
}

function Probe({ client }: { client: QueryClient }) {
  const profile = useProfile()
  const create = useCreateProfile()

  return (
    <div>
      <div data-testid="query-state">
        {profile.isError ? "error" : profile.data ? "ready" : "loading"}
      </div>
      <div data-testid="cached-name">
        {client.getQueryData<{ fullName?: string }>(PROFILE_QUERY_KEY)?.fullName ?? "none"}
      </div>
      <div data-testid="mutation-state">
        {create.isError ? "error" : create.isSuccess ? "created" : "idle"}
      </div>
      <button
        type="button"
        onClick={() =>
          create.mutate({
            fullName: "Ada Lovelace",
            riskLevel: "medium",
            investmentGoal: "Build a balanced long-term portfolio",
          })
        }
      >
        Create profile
      </button>
    </div>
  )
}

function renderProbe() {
  const client = createTestClient()
  return render(
    <QueryClientProvider client={client}>
      <Probe client={client} />
    </QueryClientProvider>,
  )
}

describe("profile hooks", () => {
  beforeEach(() => {
    restoreApiMock()
  })

  afterEach(() => {
    cleanup()
    restoreApiMock()
  })

  it("caches the created profile after onboarding submit", async () => {
    installApiMock((config) => {
      if (config.method === "post" && config.url === API_ENDPOINTS.profile) {
        return {
          full_name: "Ada Lovelace",
          risk_level: "medium",
          investment_goal: "Build a balanced long-term portfolio",
          onboarding_completed: true,
          user_state: "active",
        }
      }
      return {}
    })

    renderProbe()
    screen.getByRole("button", { name: /create profile/i }).click()

    await waitFor(() => expect(screen.getByTestId("mutation-state").textContent).toBe("created"))
    expect(screen.getByTestId("cached-name").textContent).toBe("Ada Lovelace")
  })

  it("exposes failed profile creation without overwriting cached data", async () => {
    installApiMock((config) => {
      if (config.method === "post" && config.url === API_ENDPOINTS.profile) {
        throw new NormalizedApiError({
          code: "server_error",
          message: "Profile service unavailable.",
          retryable: true,
          status: 503,
        })
      }
      return {}
    })

    renderProbe()
    screen.getByRole("button", { name: /create profile/i }).click()

    await waitFor(() => expect(screen.getByTestId("mutation-state").textContent).toBe("error"))
    expect(screen.getByTestId("cached-name").textContent).toBe("none")
  })
})
