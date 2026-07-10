export class FakeWebSocket {
  static instances: FakeWebSocket[] = []

  onopen: (() => void) | null = null
  onmessage: ((event: { data: string }) => void) | null = null
  onerror: (() => void) | null = null
  onclose: ((event?: { code?: number; reason?: string }) => void) | null = null
  closed = false
  readonly url: string

  constructor(url: string) {
    this.url = url
    FakeWebSocket.instances.push(this)
  }

  emitOpen() {
    this.onopen?.()
  }

  emitMessage(data: unknown) {
    this.onmessage?.({ data: typeof data === "string" ? data : JSON.stringify(data) })
  }

  emitError() {
    this.onerror?.()
  }

  emitClose(code?: number, reason?: string) {
    this.onclose?.({ code, reason })
  }

  close() {
    this.closed = true
    this.emitClose()
  }

  static reset() {
    FakeWebSocket.instances = []
  }
}

export function installFakeWebSocket() {
  const original = globalThis.WebSocket
  globalThis.WebSocket = FakeWebSocket as unknown as typeof WebSocket
  return () => {
    globalThis.WebSocket = original
    FakeWebSocket.reset()
  }
}
