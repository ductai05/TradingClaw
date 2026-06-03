import type { AxiosAdapter, AxiosResponse, InternalAxiosRequestConfig } from "axios"
import { AxiosError } from "axios"
import { afterEach, describe, expect, it, vi } from "vitest"

import {
  AUTH_TOKEN_READY_TIMEOUT_MS,
  api,
  apiClient,
  notifyApiAuthReady,
  setApiAuthReadyProvider,
  setApiAuthTokenProvider,
  setApiUnauthorizedHandler,
} from "./api-client"

const originalAdapter = apiClient.defaults.adapter

function okResponse(config: InternalAxiosRequestConfig): AxiosResponse<{ ok: boolean }> {
  return {
    data: { ok: true },
    status: 200,
    statusText: "OK",
    headers: {},
    config,
  }
}

function unauthorizedError(config: InternalAxiosRequestConfig) {
  return new AxiosError(
    "unauthorized",
    undefined,
    config,
    undefined,
    {
      data: {},
      status: 401,
      statusText: "Unauthorized",
      headers: {},
      config,
    },
  )
}

describe("api client auth handling", () => {
  afterEach(() => {
    apiClient.defaults.adapter = originalAdapter
    setApiAuthReadyProvider(null)
    setApiAuthTokenProvider(null)
    setApiUnauthorizedHandler(null)
    vi.useRealTimers()
  })

  it("injects a bearer token from the configured provider", async () => {
    setApiAuthTokenProvider(() => "token-123")
    apiClient.defaults.adapter = vi.fn<AxiosAdapter>(async (config) => {
      expect(config.headers.Authorization).toBe("Bearer token-123")
      return okResponse(config)
    })

    await expect(api.get("/account")).resolves.toEqual({ ok: true })
  })

  it("invokes the unauthorized handler for 401 responses", async () => {
    const unauthorizedHandler = vi.fn()
    setApiUnauthorizedHandler(unauthorizedHandler)
    apiClient.defaults.adapter = vi.fn<AxiosAdapter>(async (config) => {
      throw unauthorizedError(config)
    })

    await expect(api.get("/private")).rejects.toMatchObject({
      code: "unauthorized",
    })
    expect(unauthorizedHandler).toHaveBeenCalledTimes(1)
  })

  it("queues requests sent before auth is ready and attaches the restored token", async () => {
    let isReady = false
    let token: string | null = null
    const adapter = vi.fn<AxiosAdapter>(async (config) => {
      expect(config.headers.Authorization).toBe("Bearer token-ready")
      return okResponse(config)
    })
    setApiAuthReadyProvider(() => isReady)
    setApiAuthTokenProvider(() => token)
    apiClient.defaults.adapter = adapter

    const request = api.get("/dashboard")

    await Promise.resolve()
    expect(adapter).not.toHaveBeenCalled()

    token = "token-ready"
    isReady = true
    notifyApiAuthReady()

    await expect(request).resolves.toEqual({ ok: true })
    expect(adapter).toHaveBeenCalledTimes(1)
  })

  it("releases queued requests after the ready wait timeout when no token arrives", async () => {
    vi.useFakeTimers()
    const adapter = vi.fn<AxiosAdapter>(async (config) => {
      expect(config.headers.Authorization).toBeUndefined()
      return okResponse(config)
    })
    setApiAuthReadyProvider(() => false)
    setApiAuthTokenProvider(() => null)
    apiClient.defaults.adapter = adapter

    const request = api.get("/health")

    await vi.advanceTimersByTimeAsync(AUTH_TOKEN_READY_TIMEOUT_MS)

    await expect(request).resolves.toEqual({ ok: true })
    expect(adapter).toHaveBeenCalledTimes(1)
  })

  it("retries a 401 once with a refreshed token from the unauthorized handler", async () => {
    const adapter = vi.fn<AxiosAdapter>(async (config) => {
      if (!config.headers.Authorization?.toString().includes("token-fresh")) {
        throw unauthorizedError(config)
      }
      return okResponse(config)
    })
    const unauthorizedHandler = vi.fn(async () => ({
      retry: true,
      token: "token-fresh",
    }))
    setApiAuthTokenProvider(() => "token-old")
    setApiUnauthorizedHandler(unauthorizedHandler)
    apiClient.defaults.adapter = adapter

    await expect(api.get("/private")).resolves.toEqual({ ok: true })

    expect(adapter).toHaveBeenCalledTimes(2)
    expect(unauthorizedHandler).toHaveBeenCalledTimes(1)
  })

  it("rejects a normalized unauthorized error when recovery declines retry", async () => {
    const adapter = vi.fn<AxiosAdapter>(async (config) => {
      throw unauthorizedError(config)
    })
    const unauthorizedHandler = vi.fn(async () => ({
      retry: false,
    }))
    setApiAuthTokenProvider(() => "token-old")
    setApiUnauthorizedHandler(unauthorizedHandler)
    apiClient.defaults.adapter = adapter

    await expect(api.get("/private")).rejects.toMatchObject({
      code: "unauthorized",
    })

    expect(adapter).toHaveBeenCalledTimes(1)
    expect(unauthorizedHandler).toHaveBeenCalledTimes(1)
  })

  it("shares one unauthorized recovery decision across concurrent 401 responses", async () => {
    let resolveRecovery: ((decision: { retry: boolean; token: string }) => void) | undefined
    const adapter = vi.fn<AxiosAdapter>(async (config) => {
      if (config.headers.Authorization !== "Bearer token-fresh") {
        throw unauthorizedError(config)
      }
      return okResponse(config)
    })
    const unauthorizedHandler = vi.fn(
      () =>
        new Promise<{ retry: boolean; token: string }>((resolve) => {
          resolveRecovery = resolve
        }),
    )
    setApiAuthTokenProvider(() => "token-old")
    setApiUnauthorizedHandler(unauthorizedHandler)
    apiClient.defaults.adapter = adapter

    const requests = Promise.all([api.get("/private-a"), api.get("/private-b")])

    await vi.waitFor(() => {
      expect(unauthorizedHandler).toHaveBeenCalledTimes(1)
    })

    resolveRecovery?.({ retry: true, token: "token-fresh" })

    await expect(requests).resolves.toEqual([{ ok: true }, { ok: true }])
    expect(adapter).toHaveBeenCalledTimes(4)
  })

  it("does not retry a second time when the refreshed-token retry also returns 401", async () => {
    const adapter = vi.fn<AxiosAdapter>(async (config) => {
      throw unauthorizedError(config)
    })
    const unauthorizedHandler = vi.fn(async () => ({
      retry: true,
      token: "token-fresh",
    }))
    setApiAuthTokenProvider(() => "token-old")
    setApiUnauthorizedHandler(unauthorizedHandler)
    apiClient.defaults.adapter = adapter

    await expect(api.get("/private")).rejects.toMatchObject({
      code: "unauthorized",
    })

    expect(adapter).toHaveBeenCalledTimes(2)
  })
})
