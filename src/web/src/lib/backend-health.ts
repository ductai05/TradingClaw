import { apiClient } from "./api-client"

export type BackendConnectionStatus = "checking" | "connected" | "slow" | "disconnected"

export interface BackendHealthResponse {
  environment?: string
  status?: string
}

export interface BackendHealthState {
  description: string
  label: string
  latencyMs: number | null
  status: BackendConnectionStatus
}

interface BackendHealthOptions {
  apiBaseUrl?: string
  now?: () => number
  slowAfterMs?: number
  timeoutMs?: number
}

export const BACKEND_CHECKING_STATE: BackendHealthState = {
  description: "Backend health check is waiting for a response.",
  label: "Checking backend",
  latencyMs: null,
  status: "checking",
}

export function deriveBackendHealthBaseUrl(apiBaseUrl = apiClient.defaults.baseURL) {
  const value = apiBaseUrl?.trim()
  if (!value) {
    throw new Error("VITE_API_URL is required for backend health checks.")
  }
  return value.replace(/\/api\/v1\/?$/i, "")
}

export function mapBackendHealthResult(
  health: BackendHealthResponse | null | undefined,
  latencyMs: number | null,
  slowAfterMs = 1500,
): BackendHealthState {
  const isHealthy = health?.status?.toLowerCase() === "healthy"

  if (isHealthy && latencyMs !== null && latencyMs > slowAfterMs) {
    return {
      description: `Health endpoint responded slowly in ${latencyMs} ms.`,
      label: "Backend slow",
      latencyMs,
      status: "slow",
    }
  }

  if (isHealthy) {
    return {
      description:
        latencyMs === null
          ? "Health endpoint responded successfully."
          : `Health endpoint responded in ${latencyMs} ms.`,
      label: "Backend connected",
      latencyMs,
      status: "connected",
    }
  }

  return {
    description: "Backend health check failed or returned an unhealthy status.",
    label: "Backend disconnected",
    latencyMs,
    status: "disconnected",
  }
}

export async function checkBackendHealth(
  options: BackendHealthOptions = {},
): Promise<BackendHealthState> {
  const now = options.now ?? Date.now
  const startedAt = now()

  try {
    const response = await apiClient.request<BackendHealthResponse>({
      baseURL: deriveBackendHealthBaseUrl(options.apiBaseUrl),
      method: "get",
      timeout: options.timeoutMs ?? 3000,
      url: "/health",
    })
    const latencyMs = Math.max(0, Math.round(now() - startedAt))
    return mapBackendHealthResult(response.data, latencyMs, options.slowAfterMs)
  } catch {
    return mapBackendHealthResult(null, null, options.slowAfterMs)
  }
}
