import { beforeEach, describe, expect, it } from "vitest"

import { NormalizedApiError } from "@/lib/api-errors"
import { apiClient } from "@/lib/api-client"
import { API_ENDPOINTS } from "@/lib/api-contracts"
import { installApiMock, restoreApiMock } from "@/test/api-test-utils"
import {
  getProfile,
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
        updated_at: "2026-06-02T00:00:00.000Z",
      }),
    ).toEqual({
      id: "profile-1",
      email: "trader@example.com",
      fullName: "Ada Trader",
      avatarUrl: "https://cdn.example.com/ada.png",
      riskLevel: "high",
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

  it("keeps tests offline by replacing the Axios adapter", async () => {
    installApiMock(() => ({ full_name: "Offline User", risk_level: "low" }))

    await getProfile()

    expect(apiClient.defaults.adapter).not.toBeNull()
  })
})
