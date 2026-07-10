import { useState } from "react"
import {
  CalendarClock,
  CircleAlert,
  CircleCheck,
  CircleOff,
  Clock3,
  KeyRound,
  Plus,
  RefreshCw,
  RotateCcw,
  Trash2,
} from "lucide-react"

import { EmptyState } from "@/components/shared/empty-state"
import { GlassSurface } from "@/components/shared/glass-surface"
import { ProtectedWorkflowState } from "@/components/shared/protected-workflow-state"
import { TableSkeleton } from "@/components/shared/skeletons"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import {
  mapCredentialErrorStatus,
  type CredentialRecord,
  type CredentialStatus,
} from "../credentials-api"
import {
  CredentialConfirmDialog,
  type CredentialRotationValues,
} from "./credential-confirm-dialog"

interface CredentialManagementProps {
  credentials: CredentialRecord[]
  deletingExchangeName?: string
  error?: Error | null
  onAddCredential?: () => void
  isLoading?: boolean
  onDelete: (credential: CredentialRecord) => Promise<void> | void
  onRetry?: () => void
  onRotate: (
    credential: CredentialRecord,
    values: CredentialRotationValues,
  ) => Promise<void> | void
  operationError?: Error | null
  rotatingExchangeName?: string
  isValidating?: boolean
}

const statusCopy: Record<CredentialStatus, { className: string; icon: typeof CircleCheck }> = {
  unknown: {
    className: "border-muted-foreground/30 bg-muted/40 text-muted-foreground",
    icon: Clock3,
  },
  connected: {
    className: "border-emerald-500/30 bg-emerald-500/10 text-emerald-300",
    icon: CircleCheck,
  },
  invalid: {
    className: "border-destructive/30 bg-destructive/10 text-destructive",
    icon: CircleAlert,
  },
  timeout: {
    className: "border-amber-500/30 bg-amber-500/10 text-amber-300",
    icon: Clock3,
  },
  insufficient_permission: {
    className: "border-amber-500/30 bg-amber-500/10 text-amber-300",
    icon: CircleAlert,
  },
  disabled: {
    className: "border-muted-foreground/30 bg-muted/40 text-muted-foreground",
    icon: CircleOff,
  },
  disconnected: {
    className: "border-muted-foreground/30 bg-muted/40 text-muted-foreground",
    icon: CircleOff,
  },
  error: {
    className: "border-destructive/30 bg-destructive/10 text-destructive",
    icon: CircleAlert,
  },
  pending: {
    className: "border-amber-500/30 bg-amber-500/10 text-amber-300",
    icon: Clock3,
  },
}

function errorCopy(error: Error) {
  const status = mapCredentialErrorStatus(error)
  if (status === "unauthorized") {
    return {
      description: "Sign in again before viewing exchange credentials.",
      status,
      title: "Credentials require authentication",
    }
  }
  if (status === "validation-error") {
    return {
      description: "The credential backend rejected this request.",
      status,
      title: "Credential request rejected",
    }
  }
  if (status === "network-error") {
    return {
      description: "The credential backend could not be reached.",
      status,
      title: "Credential backend unavailable",
    }
  }
  return {
    description: "Credential settings could not be loaded.",
    status: "error" as const,
    title: "Credentials unavailable",
  }
}

function formatMetadataDate(value: string) {
  return value.slice(0, 10)
}

export function CredentialManagement({
  credentials,
  deletingExchangeName,
  error,
  isLoading = false,
  onAddCredential,
  onDelete,
  onRetry,
  onRotate,
  operationError,
  rotatingExchangeName,
  isValidating = false,
}: CredentialManagementProps) {
  const [dialog, setDialog] = useState<{
    credential: CredentialRecord
    mode: "delete" | "rotate"
  } | null>(null)

  if (isLoading) return <TableSkeleton rows={4} />

  if (error) {
    const copy = errorCopy(error)
    return (
      <ProtectedWorkflowState
        description={copy.description}
        onRetry={copy.status === "network-error" ? onRetry : undefined}
        status={copy.status}
        title={copy.title}
      />
    )
  }

  const activeCredential = dialog?.credential ?? null
  const dialogLoading = Boolean(
    activeCredential &&
      ((dialog?.mode === "rotate" && rotatingExchangeName === activeCredential.exchangeName) ||
        (dialog?.mode === "delete" && deletingExchangeName === activeCredential.exchangeName)),
  )

  async function confirmDialog(values?: CredentialRotationValues) {
    if (!dialog) return
    try {
      if (dialog.mode === "rotate" && values) {
        await onRotate(dialog.credential, values)
      }
      if (dialog.mode === "delete") {
        await onDelete(dialog.credential)
      }
      setDialog(null)
    } catch {
      // Mutation hooks emit toasts and keep the dialog open for correction or retry.
    }
  }

  return (
    <GlassSurface className="grid gap-4 p-4" variant="strong">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="flex items-center gap-2 text-sm font-semibold">
            <KeyRound className="h-4 w-4 text-primary" aria-hidden="true" />
            API Credentials
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Masked credential metadata from the backend. Raw keys are never rendered.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {onAddCredential ? (
            <Button type="button" variant="outline" size="sm" onClick={onAddCredential}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add Credential
            </Button>
          ) : null}
          {onRetry ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isLoading || isValidating}
              onClick={onRetry}
            >
              <RefreshCw
                className={cn("h-4 w-4", isValidating && "animate-spin")}
                aria-hidden="true"
              />
              Refresh
            </Button>
          ) : null}
        </div>
      </div>

      {credentials.length === 0 ? (
        <EmptyState
          icon={KeyRound}
          title="No exchange credentials connected"
          description="Add credentials through the backend credential workflow to enable exchange-backed data."
        />
      ) : null}

      {operationError ? (
        <p
          role="alert"
          className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive"
        >
          Credential operation failed. Review the request and try again.
        </p>
      ) : null}

      {credentials.length > 0 ? <div className="grid gap-3">
        {credentials.map((credential) => {
          const status = statusCopy[credential.status]
          const StatusIcon = status.icon
          const isRotating = rotatingExchangeName === credential.exchangeName
          const isDeleting = deletingExchangeName === credential.exchangeName

          return (
            <div
              key={credential.id}
            className="interactive-lift grid gap-3 rounded-lg border border-white/10 bg-white/[0.03] p-3 shadow-sm sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center"
            >
              <div className="grid min-w-0 gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-primary/20 bg-primary/10">
                    <KeyRound className="h-4 w-4 text-primary" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <div className="font-medium">{credential.providerLabel}</div>
                    <div className="text-xs text-muted-foreground">{credential.label}</div>
                  </div>
                  <Badge
                    variant="outline"
                    className={cn("capitalize", status.className)}
                  >
                    <StatusIcon className="h-3 w-3" aria-hidden="true" />
                    {credential.status}
                  </Badge>
                  {credential.status === "error" ? (
                    <Badge
                      variant="outline"
                      className="border-amber-500/30 bg-amber-500/10 text-amber-300"
                    >
                      Retry recommended
                    </Badge>
                  ) : null}
                </div>

                <div className="flex flex-wrap items-center gap-2 text-sm">
                  <code className="rounded-md border border-border/70 bg-background/40 px-2 py-1 font-mono text-xs">
                    {credential.maskedValue}
                  </code>
                  {credential.permissions.map((permission) => (
                    <Badge key={permission} variant="outline" className="capitalize">
                      {permission}
                    </Badge>
                  ))}
                  {credential.createdAt ? (
                    <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                      <CalendarClock className="h-3 w-3" aria-hidden="true" />
                      Created {formatMetadataDate(credential.createdAt)}
                    </span>
                  ) : null}
                  {credential.updatedAt ? (
                    <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                      <CalendarClock className="h-3 w-3" aria-hidden="true" />
                      Updated {formatMetadataDate(credential.updatedAt)}
                    </span>
                  ) : null}
                </div>
              </div>

              <div className="flex flex-wrap gap-2 sm:justify-end">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="interactive-lift"
                  aria-label={`Edit ${credential.label}`}
                  disabled={isRotating || isDeleting}
                  onClick={() => setDialog({ credential, mode: "rotate" })}
                >
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  {isRotating ? "Saving" : "Edit"}
                </Button>
                <Button
                  type="button"
                  variant="destructive"
                  size="sm"
                  className="interactive-lift"
                  aria-label={`Delete ${credential.label}`}
                  disabled={isRotating || isDeleting}
                  onClick={() => setDialog({ credential, mode: "delete" })}
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                  {isDeleting ? "Deleting" : "Delete"}
                </Button>
              </div>
            </div>
          )
        })}
      </div> : null}

      <CredentialConfirmDialog
        key={dialog ? `${dialog.mode}:${dialog.credential.id}` : "closed"}
        credential={activeCredential}
        loading={dialogLoading}
        mode={dialog?.mode ?? "delete"}
        open={Boolean(dialog)}
        onConfirm={confirmDialog}
        onOpenChange={(open) => {
          if (!open && !dialogLoading) setDialog(null)
        }}
      />
    </GlassSurface>
  )
}
