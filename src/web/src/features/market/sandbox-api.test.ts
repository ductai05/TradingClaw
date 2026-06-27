import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { API_ENDPOINTS } from "@/lib/api-contracts"
import { installApiMock, restoreApiMock } from "@/test/api-test-utils"
import {
  fetchSandboxBalances,
  fetchSandboxOrderDetail,
  fetchSandboxOrderHistory,
  placeSandboxOrder,
} from "./sandbox-api"

describe("sandbox-api", () => {
  beforeEach(() => {
    restoreApiMock()
    vi.unstubAllEnvs()
    vi.stubEnv("VITE_ENABLE_MOCKS", "false")
  })

  afterEach(() => {
    restoreApiMock()
    vi.unstubAllEnvs()
    vi.useRealTimers()
  })

  it("maps sandbox balances from the backend contract", async () => {
    installApiMock((config) => {
      expect(config.url).toBe(API_ENDPOINTS.sandboxBalances)
      return {
        balances: [
          {
            asset: "USDT",
            free: "1000.00",
            locked: "25.00",
            source: "binance_testnet",
            total: "1025.00",
            updated_at: "2026-06-07T00:00:00.000Z",
          },
        ],
      }
    })

    await expect(fetchSandboxBalances()).resolves.toEqual([
      {
        asset: "USDT",
        free: "1000.00",
        locked: "25.00",
        source: "binance_testnet",
        total: "1025.00",
        updatedAt: "2026-06-07T00:00:00.000Z",
      },
    ])
  })

  it("maps order history, query params, and detail fills/events", async () => {
    const seenRequests: Array<{ params?: unknown; url?: string }> = []
    installApiMock((config) => {
      seenRequests.push({ params: config.params, url: config.url })
      if (config.url === API_ENDPOINTS.sandboxOrders) {
        return {
          limit: 5,
          next_cursor: "cursor-2",
          orders: [
            {
              client_order_id: "client-1",
              created_at: "2026-06-07T00:00:00.000Z",
              cumulative_quote_qty: "68.42",
              executed_qty: "0.001",
              exchange_order_id: "99",
              fills_count: 1,
              id: "11111111-1111-1111-1111-111111111111",
              orig_qty: "0.001",
              price: "68420.00",
              side: "BUY",
              source: "binance_testnet",
              status: "FILLED",
              symbol: "BTCUSDT",
              type: "MARKET",
            },
          ],
        }
      }
      return {
        client_order_id: "client-1",
        created_at: "2026-06-07T00:00:00.000Z",
        cumulative_quote_qty: "68.42",
        events: [
          {
            created_at: "2026-06-07T00:00:01.000Z",
            event_type: "filled",
            id: "event-1",
            message: "Filled on sandbox.",
            order_id: "11111111-1111-1111-1111-111111111111",
            status: "FILLED",
          },
        ],
        executed_qty: "0.001",
        fills: [
          {
            commission: "0.000001",
            commission_asset: "BTC",
            exchange_trade_id: "trade-1",
            filled_at: "2026-06-07T00:00:01.000Z",
            id: "fill-1",
            order_id: "11111111-1111-1111-1111-111111111111",
            price: "68420.00",
            qty: "0.001",
          },
        ],
        fills_count: 1,
        id: "11111111-1111-1111-1111-111111111111",
        orig_qty: "0.001",
        price: "68420.00",
        side: "BUY",
        source: "binance_testnet",
        status: "FILLED",
        symbol: "BTCUSDT",
        type: "MARKET",
      }
    })

    await expect(fetchSandboxOrderHistory("BTCUSDT", { cursor: "cursor-1", limit: 5 })).resolves.toMatchObject({
      limit: 5,
      nextCursor: "cursor-2",
      orders: [
        {
          accountMode: "sandbox",
          clientOrderId: "client-1",
          exchangeOrderId: "99",
          fillsCount: 1,
          symbol: "BTCUSDT",
        },
      ],
    })
    await expect(fetchSandboxOrderDetail("11111111-1111-1111-1111-111111111111")).resolves.toMatchObject({
      clientOrderId: "client-1",
      events: [{ eventType: "filled", message: "Filled on sandbox." }],
      fills: [{ exchangeTradeId: "trade-1", quantity: "0.001" }],
    })

    expect(seenRequests).toEqual([
      {
        params: { cursor: "cursor-1", limit: 5, symbol: "BTCUSDT" },
        url: API_ENDPOINTS.sandboxOrders,
      },
      {
        params: undefined,
        url: `${API_ENDPOINTS.sandboxOrders}/11111111-1111-1111-1111-111111111111`,
      },
    ])
  })

  it("posts sandbox orders without adding credential fields and maps the result", async () => {
    const posts: unknown[] = []
    installApiMock((config) => {
      posts.push(config.data)
      return {
        client_order_id: "client-new",
        created_at: "2026-06-07T00:00:00.000Z",
        cumulative_quote_qty: "25.00",
        executed_qty: "0.001",
        fills: [{ price: "25000.00", quantity: "0.001", commission: "0", commission_asset: "USDT" }],
        order_id: "100",
        orig_qty: "0.001",
        price: "25000.00",
        side: "BUY",
        source: "binance_testnet",
        status: "FILLED",
        symbol: "BTCUSDT",
        type: "MARKET",
      }
    })

    await expect(
      placeSandboxOrder({
        client_order_id: "client-new",
        quote_order_qty: "25.00",
        side: "BUY",
        symbol: "BTCUSDT",
        type: "MARKET",
      }),
    ).resolves.toMatchObject({
      clientOrderId: "client-new",
      cumulativeQuoteQty: "25.00",
      fills: [{ commissionAsset: "USDT" }],
      orderId: "100",
      source: "binance_testnet",
    })
    expect(JSON.stringify(posts[0])).not.toMatch(/api_key|secret_key|masked_value/i)
  })

  it("returns explicit sandbox mock data only when mock mode is enabled", async () => {
    vi.useFakeTimers()
    vi.stubEnv("VITE_ENABLE_MOCKS", "true")

    const balances = fetchSandboxBalances()
    const order = placeSandboxOrder({
      quantity: "0.001",
      side: "BUY",
      symbol: "BTCUSDT",
      type: "MARKET",
    })

    await vi.runAllTimersAsync()

    await expect(balances).resolves.toEqual(
      expect.arrayContaining([expect.objectContaining({ asset: "USDT", free: "10000.00" })]),
    )
    await expect(order).resolves.toMatchObject({
      orderId: expect.stringMatching(/^mock-/),
      price: "68500.00",
      status: "FILLED",
    })
  })
})
