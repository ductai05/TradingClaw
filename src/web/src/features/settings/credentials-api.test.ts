import { beforeEach, describe, expect, it } from "vitest"

import { apiClient } from "@/lib/api-client"
import { API_ENDPOINTS } from "@/lib/api-contracts"
import { NormalizedApiError } from "@/lib/api-errors"
import { installApiMock, restoreApiMock } from "@/test/api-test-utils"
import {
  credentialEndpoint,
  deleteCredential,
  listCredentials,
  mapCredentialDto,
  mapCredentialErrorStatus,
  rotateCredential,
} from "./credentials-api"

describe("credentials-api", () => {
  beforeEach(() => {
    restoreApiMock()
  })

  it("maps masked backend credential metadata and drops unexpected raw secret fields", () => {
    const mapped = mapCredentialDto({
      id: "cred-1",
      exchange_name: "binance_testnet",
      key_label: "Binance testnet key",
      masked_value: "bnt_****_9K2A",
      connection_status: "connected",
      enabled: true,
      capabilities: { account_balance: true },
      last_checked_at: "2026-06-02T00:10:00.000Z",
      permissions: ["read", "trade"],
      created_at: "2026-06-01T00:00:00.000Z",
      updated_at: "2026-06-02T00:00:00.000Z",
      api_key: "SHOULD_NOT_RENDER",
      secret_key: "SHOULD_NOT_RENDER",
      encrypted_secret_key: "SHOULD_NOT_RENDER",
    })

    expect(mapped).toMatchObject({
      id: "cred-1",
      exchangeName: "binance_testnet",
      providerLabel: "Binance Testnet",
      label: "Binance testnet key",
      maskedValue: "bnt_****_9K2A",
      status: "connected",
      enabled: true,
      capabilities: { account_balance: true },
      lastCheckedAt: "2026-06-02T00:10:00.000Z",
      permissions: ["read", "trade"],
      createdAt: "2026-06-01T00:00:00.000Z",
      updatedAt: "2026-06-02T00:00:00.000Z",
    })
    expect(JSON.stringify(mapped)).not.toContain("SHOULD_NOT_RENDER")
  })

  it("normalizes credential status variants and falls back to a masked metadata placeholder", () => {
    expect(mapCredentialDto({ id: "1", provider: "binance", status: "ready" }).status).toBe(
      "connected",
    )
    expect(mapCredentialDto({ id: "2", provider: "binance", status: "disabled" }).status).toBe("disabled")
    expect(mapCredentialDto({ id: "6", provider: "binance", connection_status: "invalid" }).status).toBe("invalid")
    expect(mapCredentialDto({ id: "3", provider: "binance", status: "rotating" }).status).toBe(
      "pending",
    )
    expect(mapCredentialDto({ id: "4", provider: "binance", status: "failed" }).status).toBe(
      "error",
    )
    expect(mapCredentialDto({ id: "5", exchange_name: "binance" }).maskedValue).toBe(
      "**** **** ****",
    )
    expect(mapCredentialDto({ id: "5", exchange_name: "binance" }).status).toBe("unknown")
  })

  it("uses shared API client endpoints and payloads for list, rotate, and delete", async () => {
    const seenRequests: Array<{ method?: string; url?: string; data?: unknown }> = []
    installApiMock((config) => {
      seenRequests.push({ method: config.method, url: config.url, data: config.data })
      if (config.method === "get") {
        return [
          {
            id: "cred-1",
            exchange_name: "binance_testnet",
            key_label: "Binance testnet key",
            masked_value: "bnt_****_9K2A",
            updated_at: "2026-06-02T00:00:00.000Z",
          },
        ]
      }
      if (config.method === "delete") return undefined
      return {
        id: "cred-1",
        exchange_name: "binance_testnet",
        key_label: "Replacement key",
        masked_value: "bnt_****_77AA",
        updated_at: "2026-06-02T01:00:00.000Z",
      }
    })

    await expect(listCredentials()).resolves.toHaveLength(1)
    await expect(
      rotateCredential({
        exchangeName: "binance_testnet",
        apiKey: "[provided-api-key]",
        secretKey: "[provided-secret-key]",
        keyLabel: "Replacement key",
      }),
    ).resolves.toMatchObject({ maskedValue: "bnt_****_77AA" })
    await expect(deleteCredential("binance_testnet")).resolves.toBeUndefined()

    expect(seenRequests[0]).toMatchObject({ method: "get", url: API_ENDPOINTS.credentials })
    expect(seenRequests[1]).toMatchObject({
      method: "put",
      url: credentialEndpoint("binance_testnet"),
    })
    expect(JSON.parse(String(seenRequests[1].data))).toEqual({
      api_key: "[provided-api-key]",
      secret_key: "[provided-secret-key]",
      key_label: "Replacement key",
    })
    expect(seenRequests[2]).toMatchObject({
      method: "delete",
      url: credentialEndpoint("binance_testnet"),
    })
    expect(apiClient.defaults.adapter).not.toBeNull()
  })

  it("classifies credential API errors for protected workflow states", () => {
    expect(
      mapCredentialErrorStatus(
        new NormalizedApiError({
          code: "validation_error",
          message: "Invalid credential.",
          retryable: false,
          status: 422,
        }),
      ),
    ).toBe("validation-error")
    expect(
      mapCredentialErrorStatus(
        new NormalizedApiError({
          code: "unauthorized",
          message: "Sign in required.",
          retryable: false,
          status: 401,
        }),
      ),
    ).toBe("unauthorized")
    expect(
      mapCredentialErrorStatus(
        new NormalizedApiError({
          code: "network_error",
          message: "Backend unreachable.",
          retryable: true,
        }),
      ),
    ).toBe("network-error")
  })
})
