import { beforeEach, describe, expect, it, vi } from "vitest"

import {
  notifyDashboardAlert,
  notifyRealtimeAlert,
  notifyStreamWarning,
} from "@/components/shared/toast-events"

const toastMock = vi.hoisted(() => ({
  error: vi.fn(),
  info: vi.fn(),
  success: vi.fn(),
  warning: vi.fn(),
}))

vi.mock("sonner", () => ({
  toast: toastMock,
}))

describe("alert toast events", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("emits dashboard alert and market stream alert toasts", () => {
    notifyDashboardAlert("BTCUSDT risk alert")
    notifyRealtimeAlert("ETHUSDT stream alert")
    notifyStreamWarning("Market stream is stale")

    expect(toastMock.warning).toHaveBeenCalledTimes(3)
  })
})
