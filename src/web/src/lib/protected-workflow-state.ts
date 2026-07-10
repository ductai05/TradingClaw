import type { NormalizedApiError } from "./api-errors"

export type ProtectedWorkflowStatus =
  | "loading"
  | "ready"
  | "empty"
  | "unauthorized"
  | "validation-error"
  | "network-error"
  | "error"

export interface ProtectedWorkflowState<TData = unknown> {
  status: ProtectedWorkflowStatus
  data?: TData
  error?: NormalizedApiError | Error | null
}

export function statusFromError(error: NormalizedApiError | Error): ProtectedWorkflowStatus {
  const candidate = error as Partial<NormalizedApiError>
  if (candidate.code) {
    if (candidate.code === "unauthorized" || candidate.code === "forbidden") return "unauthorized"
    if (candidate.code === "validation_error") return "validation-error"
    if (candidate.code === "network_error" || candidate.code === "timeout" || candidate.retryable) {
      return "network-error"
    }
  }
  return "error"
}
