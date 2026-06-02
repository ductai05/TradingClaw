import { useId, useState } from "react"
import { AlertTriangle, RotateCcw, Trash2 } from "lucide-react"

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogMedia,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { cn } from "@/lib/utils"
import type { CredentialRecord } from "../credentials-api"

export interface CredentialRotationValues {
  apiKey: string
  keyLabel?: string
  secretKey: string
}

interface CredentialConfirmDialogProps {
  credential: CredentialRecord | null
  loading?: boolean
  mode: "delete" | "rotate"
  open: boolean
  onConfirm: (values?: CredentialRotationValues) => void
  onOpenChange: (open: boolean) => void
}

export function CredentialConfirmDialog({
  credential,
  loading = false,
  mode,
  open,
  onConfirm,
  onOpenChange,
}: CredentialConfirmDialogProps) {
  const apiKeyId = useId()
  const keyLabelId = useId()
  const secretKeyId = useId()
  const [apiKey, setApiKey] = useState("")
  const [keyLabel, setKeyLabel] = useState(() => credential?.label ?? "")
  const [secretKey, setSecretKey] = useState("")

  if (!credential) return null

  const activeCredential = credential
  const isRotate = mode === "rotate"
  const title = isRotate ? "Rotate credential" : "Delete credential"
  const Icon = isRotate ? RotateCcw : Trash2
  const confirmLabel = loading
    ? isRotate
      ? "Rotating credential"
      : "Deleting credential"
    : isRotate
      ? "Rotate credential"
      : "Delete credential"
  const canConfirm = !loading && (!isRotate || Boolean(apiKey.trim() && secretKey.trim()))

  function confirm() {
    if (isRotate) {
      onConfirm({
        apiKey,
        keyLabel: keyLabel.trim() || undefined,
        secretKey,
      })
      return
    }
    onConfirm()
  }

  function handleOpenChange(nextOpen: boolean) {
    if (!nextOpen) {
      setApiKey("")
      setSecretKey("")
      setKeyLabel(activeCredential.label)
    }
    onOpenChange(nextOpen)
  }

  return (
    <AlertDialog open={open} onOpenChange={handleOpenChange}>
      <AlertDialogContent
        className={cn(
          "glass-surface glass-surface-strong border-white/15 bg-background/85 shadow-2xl",
          !isRotate && "glass-surface-danger border-destructive/30",
        )}
        role="alertdialog"
      >
        <AlertDialogHeader>
          <AlertDialogMedia className={cn(isRotate ? "bg-amber-500/15" : "bg-destructive/15")}>
            <Icon
              className={cn("h-5 w-5", isRotate ? "text-amber-400" : "text-destructive")}
              aria-hidden="true"
            />
          </AlertDialogMedia>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>
            {isRotate
              ? "Confirm replacement values for this credential. The existing key will stop working after rotation."
              : "This action will permanently remove the saved exchange credential metadata."}
          </AlertDialogDescription>
        </AlertDialogHeader>

        <div className="grid gap-3 rounded-lg border border-border/70 bg-muted/20 p-3 text-sm">
          <div className="flex items-start gap-2">
            <AlertTriangle className="mt-0.5 h-4 w-4 text-amber-400" aria-hidden="true" />
            <div className="min-w-0">
              <div className="font-medium">{activeCredential.label}</div>
              <div className="text-muted-foreground">{activeCredential.providerLabel}</div>
              <div className="font-mono text-xs text-muted-foreground">
                {activeCredential.maskedValue}
              </div>
            </div>
          </div>
        </div>

        {isRotate ? (
          <div className="grid gap-3">
            <div className="grid gap-1.5">
              <Label htmlFor={apiKeyId}>Replacement API key</Label>
              <Input
                id={apiKeyId}
                autoComplete="new-password"
                type="password"
                value={apiKey}
                onChange={(event) => setApiKey(event.target.value)}
              />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor={secretKeyId}>Replacement secret key</Label>
              <Input
                id={secretKeyId}
                autoComplete="new-password"
                type="password"
                value={secretKey}
                onChange={(event) => setSecretKey(event.target.value)}
              />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor={keyLabelId}>Credential label</Label>
              <Input
                id={keyLabelId}
                value={keyLabel}
                onChange={(event) => setKeyLabel(event.target.value)}
              />
            </div>
          </div>
        ) : null}

        <AlertDialogFooter className="bg-background/60">
          <AlertDialogCancel disabled={loading}>Cancel</AlertDialogCancel>
          <AlertDialogAction
            disabled={!canConfirm}
            variant={isRotate ? "default" : "destructive"}
            onClick={confirm}
          >
            {confirmLabel}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
