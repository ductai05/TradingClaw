import { notifyRealtimeAlert, notifyStreamWarning } from "@/components/shared/toast-events"

export type WebSocketClientStatus =
  | "idle"
  | "connecting"
  | "open"
  | "stale"
  | "closed"
  | "error"
  | "unauthorized"

export interface WebSocketClientOptions<TMessage> {
  url: string
  parseMessage: (value: unknown) => TMessage | null
  onStatus: (status: WebSocketClientStatus) => void
  onMessage: (message: TMessage) => void
  onError?: (message: string) => void
  maxReconnects?: number
  staleAfterMs?: number
  reconnectBaseMs?: number
  realtimeAlertDescription?: (message: TMessage) => string | null
  unauthorizedCloseCodes?: number[]
  warnOnReconnectFailure?: boolean
}

export interface WebSocketClient {
  connect: () => void
  close: () => void
}

function parseSocketEventData(data: unknown) {
  if (typeof data !== "string") return data
  return JSON.parse(data) as unknown
}

export function redactWebSocketUrl(url: string) {
  return url
    .replace(/([?&](?:access_)?token=)[^&]+/gi, "$1[redacted]")
    .replace(/(Bearer\s+)[A-Za-z0-9._-]+/gi, "$1[redacted]")
}

export function createAuthenticatedWebSocketUrl(url: string, token?: string | null) {
  if (!token?.trim()) return url
  const target = new URL(url)
  target.searchParams.set("access_token", token.trim())
  return target.toString()
}

export function createWebSocketClient<TMessage>(
  options: WebSocketClientOptions<TMessage>,
): WebSocketClient {
  let socket: WebSocket | null = null
  let reconnectTimer: number | undefined
  let staleTimer: number | undefined
  let reconnects = 0
  let closedByClient = false
  const maxReconnects = options.maxReconnects ?? 3
  const staleAfterMs = options.staleAfterMs ?? 5000
  const reconnectBaseMs = options.reconnectBaseMs ?? 1000
  const warnOnReconnectFailure = options.warnOnReconnectFailure ?? true
  const unauthorizedCloseCodes = options.unauthorizedCloseCodes ?? [4001, 4401, 4403]

  function clearTimers() {
    if (reconnectTimer !== undefined) window.clearTimeout(reconnectTimer)
    if (staleTimer !== undefined) window.clearTimeout(staleTimer)
    reconnectTimer = undefined
    staleTimer = undefined
  }

  function scheduleStaleCheck() {
    if (staleTimer !== undefined) window.clearTimeout(staleTimer)
    staleTimer = window.setTimeout(() => {
      options.onStatus("stale")
    }, staleAfterMs)
  }

  function connect() {
    clearTimers()
    closedByClient = false
    options.onStatus("connecting")
    socket = new WebSocket(options.url)

    socket.onopen = () => {
      reconnects = 0
      options.onStatus("open")
      scheduleStaleCheck()
    }

    socket.onmessage = (event) => {
      scheduleStaleCheck()
      try {
        const parsed = parseSocketEventData(event.data)
        const message = options.parseMessage(parsed)
        if (message) {
          options.onMessage(message)
          const alertDescription = options.realtimeAlertDescription?.(message)
          if (alertDescription) notifyRealtimeAlert(alertDescription)
          options.onStatus("open")
        }
      } catch {
        options.onError?.("WebSocket sent an unreadable message.")
      }
    }

    socket.onerror = () => {
      options.onStatus("error")
      options.onError?.("WebSocket connection failed.")
    }

    socket.onclose = (event) => {
      if (closedByClient) {
        options.onStatus("closed")
        return
      }
      if (unauthorizedCloseCodes.includes(event.code)) {
        options.onStatus("unauthorized")
        options.onError?.("WebSocket authentication failed.")
        return
      }
      if (reconnects >= maxReconnects) {
        options.onStatus("closed")
        if (warnOnReconnectFailure) {
          notifyStreamWarning("Market stream closed after reconnect attempts.")
        }
        return
      }
      reconnects += 1
      options.onStatus("connecting")
      reconnectTimer = window.setTimeout(
        connect,
        Math.min(reconnectBaseMs * reconnects, 5000),
      )
    }
  }

  return {
    connect,
    close() {
      closedByClient = true
      clearTimers()
      socket?.close()
      socket = null
      options.onStatus("closed")
    },
  }
}
