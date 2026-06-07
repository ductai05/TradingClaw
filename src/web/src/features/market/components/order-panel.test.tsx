import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { cleanup, render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { API_ENDPOINTS } from "@/lib/api-contracts"
import { installApiMock, restoreApiMock } from "@/test/api-test-utils"
import { OrderPanel } from "./order-panel"

vi.mock("@/components/shared/toast-events", () => ({
  notifyInfo: vi.fn(),
}))

function createClient() {
  return new QueryClient({
    defaultOptions: {
      mutations: { retry: false },
      queries: { retry: false },
    },
  })
}

function renderOrderPanel() {
  return render(
    <QueryClientProvider client={createClient()}>
      <OrderPanel symbol="BTCUSDT" />
    </QueryClientProvider>,
  )
}

function connectedCredential(status = "connected", enabled = true) {
  return {
    id: "cred-1",
    exchange_name: "binance_testnet",
    key_label: "Desk testnet",
    enabled,
    connection_status: status,
    masked_value: "bnt_****_9K2A",
    last_checked_at: "2026-06-07T00:00:00.000Z",
    capabilities: { account_balance: true },
    created_at: "2026-06-01T00:00:00.000Z",
    updated_at: "2026-06-07T00:00:00.000Z",
  }
}

describe("OrderPanel", () => {
  beforeEach(() => {
    vi.stubEnv("VITE_ENABLE_MOCKS", "false")
    restoreApiMock()
  })

  afterEach(() => {
    cleanup()
    vi.unstubAllEnvs()
    restoreApiMock()
  })

  it("blocks sandbox order submission when selected credential is disabled", async () => {
    installApiMock((config) => {
      if (config.url === API_ENDPOINTS.credentials) return [connectedCredential("disabled", false)]
      if (String(config.url).includes("/validate")) {
        return {
          exchange_name: "binance_testnet",
          status: "disabled",
          capability: "account_balance",
          checked_at: new Date().toISOString(),
          capabilities: {},
        }
      }
      if (config.url === API_ENDPOINTS.sandboxBalances) {
        return { balances: [{ asset: "USDT", free: "1000.00", locked: "0", total: "1000.00" }] }
      }
      if (config.url === API_ENDPOINTS.sandboxOrders) return { orders: [], next_cursor: null, limit: 25 }
      return {}
    })

    renderOrderPanel()

    expect(await screen.findByText("disabled")).toBeDefined()
    expect(screen.getByText(/selected credential is disabled/i)).toBeDefined()
    expect((screen.getByRole("button", { name: /buy btc/i }) as HTMLButtonElement).disabled).toBe(true)
  })

  it("submits sandbox orders without credential secrets and renders fills and status events", async () => {
    const requests: Array<{ data?: unknown; method?: string; url?: string }> = []
    installApiMock((config) => {
      requests.push({ data: config.data, method: config.method, url: config.url })
      if (config.url === API_ENDPOINTS.credentials) return [connectedCredential()]
      if (String(config.url).includes("/validate")) {
        return {
          exchange_name: "binance_testnet",
          status: "connected",
          capability: "account_balance",
          checked_at: new Date().toISOString(),
          capabilities: { account_balance: true },
        }
      }
      if (config.url === API_ENDPOINTS.sandboxBalances) {
        return {
          balances: [
            { asset: "USDT", free: "1000.00", locked: "0", total: "1000.00" },
            { asset: "BTC", free: "0.10", locked: "0", total: "0.10" },
          ],
        }
      }
      if (config.url === API_ENDPOINTS.sandboxOrders && config.method === "get") {
        return {
          orders: [
            {
              id: "11111111-1111-1111-1111-111111111111",
              exchange_order_id: "99",
              client_order_id: "client-1",
              symbol: "BTCUSDT",
              side: "BUY",
              type: "MARKET",
              status: "FILLED",
              source: "binance_testnet",
              account_mode: "sandbox",
              price: "68420.00",
              orig_qty: "0.001",
              executed_qty: "0.001",
              cumulative_quote_qty: "68.42",
              fills_count: 1,
              created_at: "2026-06-07T00:00:00.000Z",
            },
          ],
          next_cursor: null,
          limit: 25,
        }
      }
      if (String(config.url).includes("/orders/11111111")) {
        return {
          id: "11111111-1111-1111-1111-111111111111",
          client_order_id: "client-1",
          symbol: "BTCUSDT",
          side: "BUY",
          type: "MARKET",
          status: "FILLED",
          source: "binance_testnet",
          account_mode: "sandbox",
          price: "68420.00",
          orig_qty: "0.001",
          executed_qty: "0.001",
          cumulative_quote_qty: "68.42",
          fills_count: 1,
          created_at: "2026-06-07T00:00:00.000Z",
          fills: [
            {
              id: "fill-1",
              order_id: "11111111-1111-1111-1111-111111111111",
              exchange_trade_id: "trade-1",
              price: "68420.00",
              quantity: "0.001",
              commission: "0.000001",
              commission_asset: "BTC",
              filled_at: "2026-06-07T00:00:00.000Z",
            },
          ],
          events: [
            {
              id: "event-1",
              order_id: "11111111-1111-1111-1111-111111111111",
              event_type: "filled",
              status: "FILLED",
              created_at: "2026-06-07T00:00:00.000Z",
            },
          ],
        }
      }
      if (config.url === API_ENDPOINTS.sandboxOrders && config.method === "post") {
        return {
          order_id: "100",
          client_order_id: "client-new",
          symbol: "BTCUSDT",
          side: "BUY",
          type: "MARKET",
          status: "FILLED",
          price: "0",
          orig_qty: "0",
          executed_qty: "0.001",
          cumulative_quote_qty: "25",
          fills: [],
          virtual_balance_impact: {},
          source: "binance_testnet",
          created_at: "2026-06-07T00:00:00.000Z",
        }
      }
      return {}
    })

    const user = userEvent.setup()
    renderOrderPanel()

    expect(await screen.findByText("connected")).toBeDefined()
    expect(await screen.findByText(/0.001 at 68420.00/i)).toBeDefined()
    expect(await screen.findByText(/filled \(FILLED\)/i)).toBeDefined()

    await user.type(screen.getByLabelText(/amount \(USDT\)/i), "25")
    await user.click(screen.getByRole("button", { name: /buy btc/i }))

    await waitFor(() => {
      expect(requests.some((request) => request.method === "post" && request.url === API_ENDPOINTS.sandboxOrders)).toBe(true)
    })
    const post = requests.find((request) => request.method === "post" && request.url === API_ENDPOINTS.sandboxOrders)
    expect(JSON.stringify(post?.data)).not.toMatch(/api_key|secret_key|bnt_\*\*\*\*/i)
    expect(JSON.parse(String(post?.data))).toMatchObject({
      quote_order_qty: "25",
      side: "BUY",
      symbol: "BTCUSDT",
      type: "MARKET",
    })
  })
})
