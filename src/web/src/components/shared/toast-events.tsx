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
