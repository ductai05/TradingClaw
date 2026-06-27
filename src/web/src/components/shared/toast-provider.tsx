import { Toaster } from "@/components/ui/sonner"
import { toast, useSonner } from "sonner"

export function ToastProvider() {
  return (
    <>
      <Toaster />
      <ToastCloseAll />
    </>
  )
}

function ToastCloseAll() {
  const { toasts } = useSonner()

  if (toasts.length < 2) return null

  return (
    <button
      type="button"
      className="fixed right-4 bottom-4 z-[100] rounded-md border border-border bg-popover px-3 py-1.5 text-xs font-medium text-popover-foreground shadow-lg transition-colors hover:bg-muted focus-visible:focus-premium sm:right-6"
      onClick={() => toast.dismiss()}
    >
      Close all notifications
    </button>
  )
}
