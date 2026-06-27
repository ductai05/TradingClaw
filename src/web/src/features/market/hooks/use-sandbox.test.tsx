import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { cleanup, render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import {
  usePlaceSandboxOrder,
  useSandboxBalances,
  useSandboxOrderDetail,
  useSandboxOrderHistory,
} from "./use-sandbox"

const fetchBalancesMock = vi.hoisted(() => vi.fn())
const fetchOrderDetailMock = vi.hoisted(() => vi.fn())
const fetchOrderHistoryMock = vi.hoisted(() => vi.fn())
const placeOrderMock = vi.hoisted(() => vi.fn())

vi.mock("../sandbox-api", () => ({
  fetchSandboxBalances: fetchBalancesMock,
  fetchSandboxOrderDetail: fetchOrderDetailMock,
  fetchSandboxOrderHistory: fetchOrderHistoryMock,
  placeSandboxOrder: placeOrderMock,
}))

function createClient() {
  return new QueryClient({
    defaultOptions: {
      mutations: { retry: false },
      queries: { retry: false },
    },
  })
}

function Probe({ orderId }: { orderId?: string | null }) {
  const balances = useSandboxBalances()
  const history = useSandboxOrderHistory("BTCUSDT")
  const detail = useSandboxOrderDetail(orderId)
  const placeOrder = usePlaceSandboxOrder()

  return (
    <div>
      <div data-testid="balances">{balances.data?.length ?? 0}</div>
      <div data-testid="history">{history.data?.orders.length ?? 0}</div>
      <div data-testid="detail">{detail.data?.clientOrderId ?? "empty"}</div>
      <button
        type="button"
        onClick={() =>
          placeOrder.mutate({
            quote_order_qty: "25.00",
            side: "BUY",
            symbol: "BTCUSDT",
            type: "MARKET",
          })
        }
      >
        Place order
      </button>
    </div>
  )
}

function renderProbe(orderId?: string | null) {
  const client = createClient()
  const view = render(
    <QueryClientProvider client={client}>
      <Probe orderId={orderId} />
    </QueryClientProvider>,
  )
  return { client, ...view }
}

describe("sandbox hooks", () => {
  beforeEach(() => {
    fetchBalancesMock.mockResolvedValue([{ asset: "USDT", free: "1000.00", locked: "0" }])
    fetchOrderHistoryMock.mockResolvedValue({ limit: 25, nextCursor: null, orders: [{ clientOrderId: "client-1" }] })
    fetchOrderDetailMock.mockResolvedValue({ clientOrderId: "client-1" })
    placeOrderMock.mockResolvedValue({ orderId: "100", status: "FILLED" })
  })

  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  it("loads balances and symbol-scoped order history while keeping detail disabled without an id", async () => {
    renderProbe(null)

    await waitFor(() => {
      expect(screen.getByTestId("balances").textContent).toBe("1")
      expect(screen.getByTestId("history").textContent).toBe("1")
    })
    expect(screen.getByTestId("detail").textContent).toBe("empty")
    expect(fetchOrderHistoryMock).toHaveBeenCalledWith("BTCUSDT", { limit: 25 })
    expect(fetchOrderDetailMock).not.toHaveBeenCalled()
  })

  it("loads detail only when an order id is available", async () => {
    renderProbe("11111111-1111-1111-1111-111111111111")

    await waitFor(() => expect(screen.getByTestId("detail").textContent).toBe("client-1"))
    expect(fetchOrderDetailMock).toHaveBeenCalledWith("11111111-1111-1111-1111-111111111111")
  })

  it("invalidates balances and order history after placing a sandbox order", async () => {
    const user = userEvent.setup()
    const { client } = renderProbe(null)
    const invalidate = vi.spyOn(client, "invalidateQueries")

    await user.click(screen.getByRole("button", { name: /place order/i }))

    await waitFor(() => expect(placeOrderMock).toHaveBeenCalledTimes(1))
    expect(placeOrderMock).toHaveBeenCalledWith({
      quote_order_qty: "25.00",
      side: "BUY",
      symbol: "BTCUSDT",
      type: "MARKET",
    })
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ["sandbox-balances"] })
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ["sandbox-orders"] })
  })
})
