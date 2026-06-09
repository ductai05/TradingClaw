import { useEffect, useState } from "react"

import {
  BACKEND_CHECKING_STATE,
  checkBackendHealth,
  type BackendHealthState,
} from "@/lib/backend-health"

interface UseBackendStatusOptions {
  intervalMs?: number
}

export function useBackendStatus(options: UseBackendStatusOptions = {}): BackendHealthState {
  const intervalMs = options.intervalMs ?? 10_000
  const [state, setState] = useState<BackendHealthState>(BACKEND_CHECKING_STATE)

  useEffect(() => {
    let active = true

    async function refresh() {
      const next = await checkBackendHealth()
      if (active) setState(next)
    }

    void refresh()

    if (intervalMs <= 0) {
      return () => {
        active = false
      }
    }

    const intervalId = window.setInterval(() => {
      void refresh()
    }, intervalMs)

    return () => {
      active = false
      window.clearInterval(intervalId)
    }
  }, [intervalMs])

  return state
}
