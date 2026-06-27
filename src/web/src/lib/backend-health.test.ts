import { beforeEach, describe, expect, it } from "vitest"

import { installApiMock, restoreApiMock } from "@/test/api-test-utils"
import {
  checkBackendHealth,
  deriveBackendHealthBaseUrl,
  mapBackendHealthResult,
} from "./backend-health"

describe("backend health helpers", () => {
  beforeEach(() => {
    restoreApiMock()
  })

  it("derives the public health root from the configured API base", () => {
    expect(deriveBackendHealthBaseUrl("https://api.example.test/api/v1")).toBe(
      "https://api.example.test",
    )
    expect(deriveBackendHealthBaseUrl("https://api.example.test/api/v1/")).toBe(
      "https://api.example.test",
    )
    expect(deriveBackendHealthBaseUrl("https://api.example.test/custom")).toBe(
      "https://api.example.test/custom",
    )
  })

  it("uses the shared API client against the public /health endpoint", async () => {
    const seenRequests: Array<{ baseURL?: string; timeout?: number; url?: string }> = []
    installApiMock((config) => {
      seenRequests.push({
        baseURL: config.baseURL,
        timeout: config.timeout,
        url: config.url,
      })
      return { environment: "test", status: "healthy" }
    })

    await expect(
      checkBackendHealth({
        apiBaseUrl: "https://api.example.test/api/v1",
        now: (() => {
          const values = [100, 184]
          return () => values.shift() ?? 184
        })(),
      }),
    ).resolves.toMatchObject({
      label: "Backend connected",
      latencyMs: 84,
      status: "connected",
    })

    expect(seenRequests).toEqual([
      {
        baseURL: "https://api.example.test",
        timeout: 3000,
        url: "/health",
      },
    ])
  })

  it("maps slow, unhealthy, and failed health checks into user-facing states", () => {
    expect(mapBackendHealthResult({ environment: "test", status: "healthy" }, 2200)).toMatchObject({
      label: "Backend slow",
      status: "slow",
    })
    expect(mapBackendHealthResult({ environment: "test", status: "degraded" }, 80)).toMatchObject({
      label: "Backend disconnected",
      status: "disconnected",
    })
    expect(mapBackendHealthResult(null, null)).toMatchObject({
      label: "Backend disconnected",
      status: "disconnected",
    })
  })
})
