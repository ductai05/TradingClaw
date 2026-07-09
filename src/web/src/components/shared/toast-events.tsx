/* eslint-disable react-refresh/only-export-components */
import { toast } from "sonner"
import { statusFromError } from "@/lib/protected-workflow-state"
export { ToastProvider } from "./toast-provider"

type ToastVariant = "success" | "error" | "warning" | "info"

interface ToastEvent {
  title: string
  description?: string
  variant?: ToastVariant
  id?: string
}

function dispatchToast({ title, description, id, variant = "info" }: ToastEvent) {
  const options = { description, id }

  if (variant === "success") {
    toast.success(title, options)
    return
  }
  if (variant === "error") {
    toast.error(title, options)
    return
  }
  if (variant === "warning") {
    toast.warning(title, options)
    return
  }
  toast.info(title, options)
}

export function notifySuccess(title: string, description?: string) {
  dispatchToast({ title, description, variant: "success" })
}

export function notifyError(title: string, description?: string) {
  dispatchToast({ title, description, variant: "error" })
}

export function notifyWarning(title: string, description?: string) {
  dispatchToast({ title, description, variant: "warning" })
}

export function notifyInfo(title: string, description?: string) {
  dispatchToast({ title, description, variant: "info" })
}

export function notifyUnexpectedError(description?: string) {
  dispatchToast({
    title: "Unexpected application error",
    description,
    variant: "warning",
  })
}

export function notifyLoginSucceeded() {
  notifySuccess("Signed in", "Session restored.")
}

export function notifyLoginFailed(error: { message: string }) {
  notifyError("Sign in failed", error.message)
}

export function notifyRealtimeAlert(description: string) {
  dispatchToast({
    title: "New real-time alert",
    description,
    variant: "warning",
  })
}

if (typeof window !== "undefined") {
  // @ts-expect-error E2E testing hook
  window.__E2E_MOCK_ALERT__ = notifyRealtimeAlert
}

export function notifySignOut(remoteFailed = false) {
  dispatchToast({
    title: remoteFailed ? "Signed out locally" : "Signed out",
    description: remoteFailed
      ? "Remote sign out failed, but local session storage was cleared."
      : "Your session was closed.",
    variant: remoteFailed ? "warning" : "success",
  })
}

export function notifyProfileSaved() {
  notifySuccess("Profile saved", "Account details were updated.")
}

export function notifySettingsSaved() {
  notifySuccess("Settings saved", "Preferences were updated.")
}

export function notifySettingsFailed(error: Error) {
  const status = statusFromError(error)

  if (status === "validation-error") {
    notifyWarning("Settings save failed", "Review settings before saving.")
    return
  }
  if (status === "unauthorized") {
    notifyWarning("Settings save failed", "Sign in again before saving settings.")
    return
  }
  if (status === "network-error") {
    notifyError("Settings save failed", "The settings backend could not be reached.")
    return
  }
  notifyError("Settings save failed", error.message)
}

export function notifyCredentialRotated() {
  notifySuccess("Credential rotated", "The exchange credential was refreshed.")
}

export function notifyCredentialAdded() {
  notifySuccess("Credential saved", "The exchange credential was added.")
}

export function notifyCredentialDeleted() {
  notifySuccess("Credential deleted", "The exchange credential was removed.")
}

export function notifyCredentialFailed(operation: "add" | "delete" | "rotate", error: Error) {
  const status = statusFromError(error)
  const title =
    operation === "add"
      ? "Credential save failed"
      : operation === "rotate"
        ? "Credential rotation failed"
        : "Credential deletion failed"

  if (status === "validation-error") {
    notifyWarning(title, "The backend rejected the credential request.")
    return
  }
  if (status === "unauthorized") {
    notifyWarning(title, "Sign in again before changing exchange credentials.")
    return
  }
  if (status === "network-error") {
    notifyError(title, "The credential backend could not be reached.")
    return
  }
  notifyError(title, error.message)
}

export function notifyBotCreated(strategy?: string) {
  notifySuccess("Bot simulation created", strategy ? `${strategy} is evaluating.` : "Simulation is evaluating.")
}

export function notifyBotValidationWarning(message: string) {
  notifyWarning("Validation error", message)
}

export function notifyBotCreateFailed(error: Error) {
  notifyError("Bot creation failed", error.message)
}

export function notifyBotPendingEvaluation(simulationId?: string) {
  notifyInfo(
    "Bot simulation pending",
    simulationId ? `${simulationId} is evaluating.` : "Simulation is evaluating.",
  )
}

export function notifyBotRetry(simulationId?: string) {
  notifyWarning(
    "Retrying bot simulation",
    simulationId ? `${simulationId} will be refreshed.` : "Simulation will be refreshed.",
  )
}

export function notifyDashboardAlert(description: string) {
  dispatchToast({
    title: "Dashboard alert",
    description,
    variant: "warning",
  })
}

let lastStreamWarningDescription: string | null = null
let lastStreamWarningAt = 0
const STREAM_WARNING_COOLDOWN_MS = 30_000
const STREAM_WARNING_TOAST_ID = "market-stream-status"

export function resetStreamWarningSuppressionForTests() {
  lastStreamWarningDescription = null
  lastStreamWarningAt = 0
}

export function notifyStreamWarning(description: string) {
  const now = Date.now()
  if (
    description === lastStreamWarningDescription &&
    now - lastStreamWarningAt < STREAM_WARNING_COOLDOWN_MS
  ) {
    return
  }

  lastStreamWarningDescription = description
  lastStreamWarningAt = now

  dispatchToast({
    title: "Market stream status",
    description,
    id: STREAM_WARNING_TOAST_ID,
    variant: "warning",
  })
}
