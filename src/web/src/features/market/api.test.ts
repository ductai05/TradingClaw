

import { afterEach, beforeEach, describe, expect, it } from "vitest"

import { API_ENDPOINTS } from "@/lib/api-contracts"
import { installApiMock, restoreApiMock } from "@/test/api-test-utils"
import { fetchAssetSummaries, fetchOrderBook, fetchRecentTrades } from "./api"

describe("market api", () => {
  beforeEach(() => {
    restoreApiMock()
  })

  afterEach(() => {
    restoreApiMock()
  })

  it("maps Backend D0.1 asset summaries and explicit unsupported funding", async () => {
    const requests: Array<{ params?: unknown; url?: string }> = []
    installApiMock((config) => {
      requests.push({ params: config.params, url: config.url })
      return {
        provider: "binance",
        source: "binance_testnet",
        retrieved_at: "2026-06-07T00:00:00.000Z",
        unavailable: [],
        assets: [
          {
            symbol: "BTCUSDT",
            base_asset: "BTC",
            quote_asset: "USDT",
            provider: "binance",
            display_name: "Bitcoin",
            icon_key: "btc",
            status: "TRADING",
            last_price: "68420.50",
            change_24h_pct: "1.25",
            volume_24h: "12345.67",
            trading_rules: {
              min_quantity: "0.00001",
              min_notional: "5",
              step_size: "0.00001",
              tick_size: "0.01",
              quote_precision: 2,
              base_precision: 8,
              supported_intervals: ["1m", "1h"],
              supported_order_types: ["MARKET", "LIMIT"],
            },
            funding: {
              supported: false,
              state: "unsupported",
              rate: null,
              next_funding_time: null,
              source: null,
            },
          },
        ],
      }
    })

    await expect(fetchAssetSummaries("binance", { quoteAsset: "USDT", symbols: ["btcusdt"] }))
      .resolves.toMatchObject({
        assets: [
          {
            symbol: "BTCUSDT",
            lastPrice: 68420.5,
            changePct: 1.25,
            funding: { supported: false, state: "unsupported" },
            tradingRules: { supportedOrderTypes: ["MARKET", "LIMIT"] },
          },
        ],
      })
    expect(requests[0]).toMatchObject({
      url: `${API_ENDPOINTS.marketData}/binance/asset-summaries`,
    })
  })

  it("maps read-only order book and recent trades endpoints", async () => {
    const urls: string[] = []
    installApiMock((config) => {
      urls.push(String(config.url))
      if (String(config.url).includes("order-book")) {
        return {
          symbol: "BTCUSDT",
          provider: "binance",
          source: "binance_testnet",
          depth: 20,
          timestamp: "2026-06-07T00:00:00.000Z",
          last_update_id: "100",
          bids: [{ price: "68420.00", quantity: "0.10" }],
          asks: [{ price: "68425.00", quantity: "0.20" }],
        }
      }
      return {
        symbol: "BTCUSDT",
        provider: "binance",
        source: "binance_testnet",
        timestamp: "2026-06-07T00:00:00.000Z",
        trades: [
          {
            trade_id: "99",
            price: "68421.00",
            quantity: "0.01",
            side: "unknown",
            timestamp: "2026-06-07T00:00:00.000Z",
            source: "binance_testnet",
          },
        ],
      }
    })

    await expect(fetchOrderBook("BTCUSDT")).resolves.toMatchObject({
      bids: [{ price: "68420.00" }],
      asks: [{ price: "68425.00" }],
      lastUpdateId: "100",
    })
    await expect(fetchRecentTrades("BTCUSDT")).resolves.toMatchObject({
      trades: [{ tradeId: "99", side: "unknown" }],
    })
    expect(urls).toEqual([
      `${API_ENDPOINTS.marketData}/binance/order-book/BTCUSDT`,
      `${API_ENDPOINTS.marketData}/binance/trades/BTCUSDT`,
    ])
  })
})
