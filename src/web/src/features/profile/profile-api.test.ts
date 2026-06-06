import { beforeEach, describe, expect, it } from "vitest"

import { NormalizedApiError } from "@/lib/api-errors"
import { apiClient } from "@/lib/api-client"
import { API_ENDPOINTS } from "@/lib/api-contracts"
import { installApiMock, restoreApiMock } from "@/test/api-test-utils"
import {
  AVATAR_UPLOAD_CONTRACT,
  createProfile,
  createProfileSummary,
  getProfile,
  isProfileMissingError,
  mapProfileDto,
  mapProfileErrorStatus,
  updateProfile,
} from "./profile-api"

describe("profile-api", () => {
  beforeEach(() => {
    restoreApiMock()
  })

  it("maps backend profile naming variants into form-friendly values", () => {
    expect(
      mapProfileDto({
        id: "profile-1",
        email: "trader@example.com",
        full_name: "Ada Trader",
        avatar_url: "https://cdn.example.com/ada.png",
        risk_level: "high",
        investment_goal: "Grow capital steadily",
        onboarding_completed: true,
        user_state: "active",
        updated_at: "2026-06-02T00:00:00.000Z",
      }),
    ).toEqual({
      id: "profile-1",
      email: "trader@example.com",
      fullName: "Ada Trader",
      avatarUrl: "https://cdn.example.com/ada.png",
      riskLevel: "high",
      investmentGoal: "Grow capital steadily",
      onboardingCompleted: true,
      userState: "active",
      updatedAt: "2026-06-02T00:00:00.000Z",
    })
  })

  it("reads and updates profile data through the shared API client", async () => {
    const seenRequests: Array<{ method?: string; url?: string; data?: unknown }> = []
    installApiMock((config) => {
      seenRequests.push({ method: config.method, url: config.url, data: config.data })
      return {
        fullName: "Grace Hopper",
        avatarUrl: "",
        riskLevel: "medium",
      }
    })

    await expect(getProfile()).resolves.toMatchObject({ fullName: "Grace Hopper" })
    await expect(
      updateProfile({
        fullName: "Grace Risk",
        avatarUrl: "",
        riskLevel: "low",
      }),
    ).resolves.toMatchObject({ riskLevel: "medium" })

    expect(API_ENDPOINTS.profile).toBe("/profiles/me")
    expect(seenRequests[0]).toMatchObject({ method: "get", url: "/profiles/me" })
    expect(seenRequests[1]).toMatchObject({ method: "patch", url: "/profiles/me" })
    expect(JSON.parse(String(seenRequests[1].data))).toEqual({
      full_name: "Grace Risk",
      avatar_url: "",
      risk_level: "low",
    })
  })

  it("creates a profile only through the explicit onboarding create contract", async () => {
    const seenRequests: Array<{ method?: string; url?: string; data?: unknown }> = []
    installApiMock((config) => {
      seenRequests.push({ method: config.method, url: config.url, data: config.data })
      return {
        id: "profile-created",
        email: "ada@example.com",
        full_name: "Ada Lovelace",
        avatar_url: "data:image/png;base64,abc",
        risk_level: "medium",
        investment_goal: "Build a balanced long-term portfolio",
        onboarding_completed: true,
        user_state: "active",
        updated_at: "2026-06-03T00:00:00.000Z",
      }
    })

    await expect(
      createProfile({
        fullName: "Ada Lovelace",
        email: "ada@example.com",
        avatarUrl: "data:image/png;base64,abc",
        riskLevel: "medium",
        investmentGoal: "Build a balanced long-term portfolio",
      }),
    ).resolves.toEqual({
      id: "profile-created",
      email: "ada@example.com",
      fullName: "Ada Lovelace",
      avatarUrl: "data:image/png;base64,abc",
      riskLevel: "medium",
      investmentGoal: "Build a balanced long-term portfolio",
      onboardingCompleted: true,
      userState: "active",
      updatedAt: "2026-06-03T00:00:00.000Z",
    })

    expect(seenRequests[0]).toMatchObject({ method: "post", url: "/profiles/me" })
    expect(JSON.parse(String(seenRequests[0].data))).toEqual({
      full_name: "Ada Lovelace",
      email: "ada@example.com",
      avatar_url: "data:image/png;base64,abc",
      risk_level: "medium",
      investment_goal: "Build a balanced long-term portfolio",
      onboarding_completed: true,
      user_state: "active",
    })
  })

  it("omits unsupported avatar values from profile creation payloads", async () => {
    const seenRequests: Array<{ data?: unknown }> = []
    installApiMock((config) => {
      seenRequests.push({ data: config.data })
      return {
        full_name: "No Avatar",
        risk_level: "low",
        investment_goal: "Start safely",
        onboarding_completed: true,
        user_state: "active",
      }
    })

    await createProfile({
      fullName: "No Avatar",
      riskLevel: "low",
      investmentGoal: "Start safely",
      avatarUrl: "blob:http://localhost/avatar-preview",
    })

    expect(JSON.parse(String(seenRequests[0].data))).toEqual({
      full_name: "No Avatar",
      risk_level: "low",
      investment_goal: "Start safely",
      onboarding_completed: true,
      user_state: "active",
    })
  })

  it("documents avatar upload as disabled until a durable backend contract exists", () => {
    expect(AVATAR_UPLOAD_CONTRACT.supported).toBe(false)
    expect(AVATAR_UPLOAD_CONTRACT.status).toBe("backend-contract-missing")
    expect(AVATAR_UPLOAD_CONTRACT.requiredBackendContract).toContain("avatar upload endpoint")
  })

  it("creates profile summaries from profile data with auth-user fallback", () => {
    expect(
      createProfileSummary(
        {
          avatarUrl: "",
          email: "profile@example.com",
          fullName: "Profile Name",
          riskLevel: "low",
          userState: "active",
        },
        {
          avatarUrl: "https://cdn.example.com/fallback.png",
          email: "auth@example.com",
          fullName: "Auth Name",
          id: "auth-1",
          riskLevel: "high",
        },
      ),
    ).toEqual({
      avatarUrl: "https://cdn.example.com/fallback.png",
      displayName: "Profile Name",
      email: "profile@example.com",
      initials: "PN",
      profileStateLabel: "Profile active",
      riskLabel: "Low risk",
      riskLevel: "low",
      userState: "active",
    })
  })

  it("creates profile summaries safely when userState is an object or dictionary", () => {
    expect(
      createProfileSummary(
        {
          avatarUrl: "",
          email: "profile@example.com",
          fullName: "Profile Name",
          riskLevel: "low",
          userState: { status: "suspended" } as unknown as string,
        },
        null,
      ),
    ).toMatchObject({
      profileStateLabel: "Profile suspended",
    })

    expect(
      createProfileSummary(
        {
          avatarUrl: "",
          email: "profile@example.com",
          fullName: "Profile Name",
          riskLevel: "low",
          userState: {} as unknown as string,
        },
        null,
      ),
    ).toMatchObject({
      profileStateLabel: "Profile available",
    })
  })

  it("does not use the frontend /profile route as the current-user API contract", () => {
    expect(API_ENDPOINTS.profile).not.toBe("/profile")
  })

  it("classifies validation, unauthorized, and network errors for protected workflow states", () => {
    expect(
      mapProfileErrorStatus(
        new NormalizedApiError({
          code: "validation_error",
          message: "Invalid profile.",
          retryable: false,
          status: 422,
        }),
      ),
    ).toBe("validation-error")
    expect(
      mapProfileErrorStatus(
        new NormalizedApiError({
          code: "unauthorized",
          message: "Sign in required.",
          retryable: false,
          status: 401,
        }),
      ),
    ).toBe("unauthorized")
    expect(
      mapProfileErrorStatus(
        new NormalizedApiError({
          code: "network_error",
          message: "Backend unreachable.",
          retryable: true,
        }),
      ),
    ).toBe("network-error")
  })

  it("detects profile 404 as missing profile without treating it as an auth failure", () => {
    const missingProfile = new NormalizedApiError({
      code: "not_found",
      message: "Profile not found.",
      retryable: false,
      status: 404,
    })
    const unauthorized = new NormalizedApiError({
      code: "unauthorized",
      message: "Sign in required.",
      retryable: false,
      status: 401,
    })

    expect(isProfileMissingError(missingProfile)).toBe(true)
    expect(isProfileMissingError(unauthorized)).toBe(false)
  })

  it("keeps tests offline by replacing the Axios adapter", async () => {
    installApiMock(() => ({ full_name: "Offline User", risk_level: "low" }))

    await getProfile()

    expect(apiClient.defaults.adapter).not.toBeNull()
  })
})
