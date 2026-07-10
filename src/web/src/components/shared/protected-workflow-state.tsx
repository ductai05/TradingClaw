import { AlertTriangle, Lock, RefreshCw } from "lucide-react"

import { Button } from "@/components/ui/button"
import { CardSkeleton } from "./skeletons"

interface ProtectedWorkflowStateProps {
  description?: string
  onRetry?: () => void
  status: "loading" | "empty" | "unauthorized" | "validation-error" | "network-error" | "error"
  title?: string
}

const copy = {
  empty: {
    title: "No data available",
    description: "This workflow has no records yet.",
  },
  unauthorized: {
    title: "Authentication required",
    description: "Sign in again to continue this protected workflow.",
  },
  "validation-error": {
    title: "Review required",
    description: "Some values need attention before this workflow can continue.",
  },
  "network-error": {
    title: "Network unavailable",
    description: "The backend request could not be completed.",
  },
  error: {
    title: "Workflow unavailable",
    description: "This workflow could not be loaded.",
  },
} as const

export function ProtectedWorkflowState({
  description,
  onRetry,
  status,
  title,
}: ProtectedWorkflowStateProps) {
  if (status === "loading") return <CardSkeleton />

  const stateCopy = copy[status]
  const Icon = status === "unauthorized" ? Lock : AlertTriangle

  return (
    <div className="glass-surface flex flex-col items-center justify-center gap-3 px-4 py-10 text-center">
      <Icon className="h-8 w-8 text-muted-foreground" aria-hidden="true" />
      <div className="grid gap-1">
        <h3 className="text-base font-semibold">{title ?? stateCopy.title}</h3>
        <p className="mx-auto max-w-sm text-sm text-muted-foreground">
          {description ?? stateCopy.description}
        </p>
      </div>
      {onRetry ? (
        <Button type="button" variant="outline" onClick={onRetry}>
          <RefreshCw className="h-4 w-4" aria-hidden="true" />
          Retry
        </Button>
      ) : null}
    </div>
  )
}
