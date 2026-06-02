/* eslint-disable react-refresh/only-export-components */
import { toast } from "sonner"
export { ToastProvider } from "./toast-provider"

type ToastVariant = "success" | "error" | "warning" | "info"

interface ToastEvent {
  title: string
  description?: string
  variant?: ToastVariant
}

function dispatchToast({ title, description, variant = "info" }: ToastEvent) {
  if (variant === "success") {
    toast.success(title, { description })
    return
  }
  if (variant === "error") {
    toast.error(title, { description })
    return
  }
  if (variant === "warning") {
    toast.warning(title, { description })
    return
  }
  toast.info(title, { description })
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

export function notifyRealtimeAlert(description: string) {
  dispatchToast({
    title: "New real-time alert",
    description,
    variant: "warning",
  })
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

export function notifyCredentialRotated() {
  notifySuccess("Credential rotated", "The exchange credential was refreshed.")
}

export function notifyCredentialDeleted() {
  notifySuccess("Credential deleted", "The exchange credential was removed.")
}

export function notifyBotCreated(strategy?: string) {
  notifySuccess("Bot simulation created", strategy ? `${strategy} is evaluating.` : "Simulation is evaluating.")
}

export function notifyDashboardAlert(description: string) {
  dispatchToast({
    title: "Dashboard alert",
    description,
    variant: "warning",
  })
}

export function notifyStreamWarning(description: string) {
  dispatchToast({
    title: "Market stream warning",
    description,
    variant: "warning",
  })
}
