import { beforeEach, describe, expect, it, vi } from "vitest"
import { toast } from "sonner"

import {
  notifyDashboardAlert,
  notifyRealtimeAlert,
  notifyStreamWarning,
} from "@/components/shared/toast-events"

describe("alert toast events", () => {
  beforeEach(() => {
    vi.restoreAllMocks()
  })

  it("emits dashboard alert and market stream alert toasts", () => {
    const warningSpy = vi.spyOn(toast, "warning").mockImplementation(() => "")

    notifyDashboardAlert("BTCUSDT risk alert")
    notifyRealtimeAlert("ETHUSDT stream alert")
    notifyStreamWarning("Market stream is stale")

    expect(warningSpy).toHaveBeenCalledTimes(3)
  })
})
