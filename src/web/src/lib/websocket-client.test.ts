import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { buildMarketStreamUrl } from "./ws-client"
import {
  createAuthenticatedWebSocketUrl,
  createWebSocketClient,
  redactWebSocketUrl,
  type WebSocketClientStatus,
} from "./websocket-client"
import { notifyRealtimeAlert, notifyStreamWarning } from "@/components/shared/toast-events"

const notifyRealtimeAlertMock = vi.hoisted(() => vi.fn())
const notifyStreamWarningMock = vi.hoisted(() => vi.fn())

vi.mock("@/components/shared/toast-events", () => ({
  notifyRealtimeAlert: notifyRealtimeAlertMock,
  notifyStreamWarning: notifyStreamWarningMock,
}))

class FakeWebSocket {
  static instances: FakeWebSocket[] = []
  onopen: (() => void) | null = null
  onmessage: ((event: { data: string }) => void) | null = null
  onerror: (() => void) | null = null
  onclose: ((event: { code: number }) => void) | null = null
  closed = false
  url: string

  constructor(url: string) {
    this.url = url
    FakeWebSocket.instances.push(this)
  }

  close() {
    this.closed = true
    this.onclose?.({ code: 1000 })
  }
}

describe("websocket client", () => {
  const originalWebSocket = globalThis.WebSocket

  beforeEach(() => {
    vi.useFakeTimers()
    FakeWebSocket.instances = []
    globalThis.WebSocket = FakeWebSocket as unknown as typeof WebSocket
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.clearAllMocks()
    globalThis.WebSocket = originalWebSocket
  })

  it("builds env-derived market stream URLs and redacts tokens", () => {
    expect(buildMarketStreamUrl("btcusdt", "wss://stream.example.test/ws/market")).toBe(
      "wss://stream.example.test/ws/market/BTCUSDT",
    )
    expect(redactWebSocketUrl("wss://example.test?access_token=secret.jwt&x=1")).toBe(
      "wss://example.test?access_token=[redacted]&x=1",
    )
    expect(createAuthenticatedWebSocketUrl("wss://example.test/stream", "token-123")).toBe(
      "wss://example.test/stream?access_token=token-123",
    )
  })

  it("connects, receives messages, marks stale, reconnects, and closes", () => {
    const statuses: WebSocketClientStatus[] = []
    const messages: unknown[] = []
    const client = createWebSocketClient({
      url: "wss://example.test/stream",
      staleAfterMs: 1000,
      reconnectBaseMs: 100,
      maxReconnects: 1,
      onStatus: (status) => statuses.push(status),
      onMessage: (message) => messages.push(message),
      parseMessage: (value) => value,
      realtimeAlertDescription: () => "BTCUSDT stop loss triggered",
    })

    client.connect()
    const firstSocket = FakeWebSocket.instances[0]
    firstSocket.onopen?.()
    firstSocket.onmessage?.({ data: JSON.stringify({ type: "alert" }) })
    vi.advanceTimersByTime(1000)
    firstSocket.onclose?.({ code: 1006 })
    vi.advanceTimersByTime(100)
    client.close()

    expect(statuses).toContain("connecting")
    expect(statuses).toContain("open")
    expect(statuses).toContain("stale")
    expect(statuses).toContain("closed")
    expect(FakeWebSocket.instances).toHaveLength(2)
    expect(messages).toEqual([{ type: "alert" }])
    expect(notifyRealtimeAlert).toHaveBeenCalledWith("BTCUSDT stop loss triggered")
    expect(notifyStreamWarning).not.toHaveBeenCalledWith("Market stream is stale.")
  })

  it("reports unauthorized close codes without reconnecting", () => {
    const statuses: WebSocketClientStatus[] = []
    const errors: string[] = []
    const client = createWebSocketClient({
      url: "wss://example.test/stream",
      onStatus: (status) => statuses.push(status),
      onMessage: vi.fn(),
      onError: (message) => errors.push(message),
      parseMessage: (value) => value,
    })

    client.connect()
    FakeWebSocket.instances[0].onclose?.({ code: 4401 })

    expect(statuses).toContain("unauthorized")
    expect(errors).toContain("WebSocket authentication failed.")
    expect(FakeWebSocket.instances).toHaveLength(1)
  })

  it("surfaces malformed payloads without crashing", () => {
    const errors: string[] = []
    const client = createWebSocketClient({
      url: "wss://example.test/stream",
      onStatus: vi.fn(),
      onMessage: vi.fn(),
      onError: (message) => errors.push(message),
      parseMessage: (value) => value,
    })

    client.connect()
    FakeWebSocket.instances[0].onmessage?.({ data: "not json" })

    expect(errors).toContain("WebSocket sent an unreadable message.")
  })

  it("uses status callbacks for socket errors and emits one warning after exhausted reconnects", () => {
    const statuses: WebSocketClientStatus[] = []
    const client = createWebSocketClient({
      url: "wss://example.test/stream",
      maxReconnects: 0,
      onStatus: (status) => statuses.push(status),
      onMessage: vi.fn(),
      onError: vi.fn(),
      parseMessage: (value) => value,
    })

    client.connect()
    FakeWebSocket.instances[0].onerror?.()
    FakeWebSocket.instances[0].onclose?.({ code: 1006 })

    expect(statuses).toContain("error")
    expect(notifyStreamWarning).toHaveBeenCalledWith(
      "Market stream closed after reconnect attempts.",
    )
    expect(notifyStreamWarning).not.toHaveBeenCalledWith("Market stream connection failed.")
  })

  it("can suppress reconnect-exhausted warning when a feature owns status display", () => {
    const client = createWebSocketClient({
      url: "wss://example.test/stream",
      maxReconnects: 0,
      onStatus: vi.fn(),
      onMessage: vi.fn(),
      onError: vi.fn(),
      parseMessage: (value) => value,
      warnOnReconnectFailure: false,
    })

    client.connect()
    FakeWebSocket.instances[0].onclose?.({ code: 1006 })

    expect(notifyStreamWarning).not.toHaveBeenCalledWith(
      "Market stream closed after reconnect attempts.",
    )
  })
})
