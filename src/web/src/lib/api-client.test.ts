import type { AxiosAdapter, AxiosResponse, InternalAxiosRequestConfig } from "axios"
import { AxiosError } from "axios"
import { afterEach, describe, expect, it, vi } from "vitest"

import {
  api,
  apiClient,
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
    setApiAuthTokenProvider(null)
    setApiUnauthorizedHandler(null)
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
})
