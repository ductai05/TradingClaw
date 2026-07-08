import { useEffect, useId, useState } from "react"
import { Database } from "lucide-react"

import { GlassSurface } from "@/components/shared/glass-surface"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { useCredentials, useRotateCredential, useValidateCredential, useDeleteCredential } from "../use-credentials"
import { notifyWarning, notifySuccess } from "@/components/shared/toast-events"
import { cn } from "@/lib/utils"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"

const statusClass: Record<string, string> = {
  unknown: "border-muted-foreground/30 bg-muted/40 text-muted-foreground",
  connected: "border-emerald-500/30 bg-emerald-500/10 text-emerald-300",
  invalid: "border-destructive/30 bg-destructive/10 text-destructive",
  timeout: "border-amber-500/30 bg-amber-500/10 text-amber-300",
  insufficient_permission: "border-amber-500/30 bg-amber-500/10 text-amber-300",
  disabled: "border-muted-foreground/30 bg-muted/40 text-muted-foreground",
  disconnected: "border-muted-foreground/30 bg-muted/40 text-muted-foreground",
  error: "border-destructive/30 bg-destructive/10 text-destructive",
  pending: "border-amber-500/30 bg-amber-500/10 text-amber-300",
}

export function CredentialsSettingsTab() {
  const credentialsQuery = useCredentials()
  const rotateMutation = useRotateCredential()
  const validateMutation = useValidateCredential()

  const binanceCredential = credentialsQuery.data?.find(
    (c) => c.exchangeName === "binance_testnet"
  )

  useEffect(() => {
    if (binanceCredential?.enabled) {
      validateMutation.mutate(binanceCredential.exchangeName)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [binanceCredential?.exchangeName, binanceCredential?.enabled])

  const apiKeyId = useId()
  const secretKeyId = useId()
  const keyLabelId = useId()

  const [apiKey, setApiKey] = useState("")
  const [secretKey, setSecretKey] = useState("")
  const [keyLabel, setKeyLabel] = useState<string | null>(null)

  const isSaving = rotateMutation.isPending
  const deleteMutation = useDeleteCredential()

  async function handleDisconnect() {
    if (!binanceCredential) return
    try {
      await deleteMutation.mutateAsync(binanceCredential.exchangeName)
      notifySuccess("Credential deleted", "Your Binance Testnet credentials have been successfully disconnected.")
      await credentialsQuery.refetch()
    } catch {
      // useDeleteCredential already emits the failure toast.
    }
  }

  async function handleUpdateCredentials() {
    const apiVal = apiKey.trim()
    const secretVal = secretKey.trim()

    if (!apiVal || !secretVal) {
      notifyWarning("Validation failed", "API Key and Secret Key are required.")
      return
    }

    const resolvedLabel = keyLabel !== null ? keyLabel : (binanceCredential?.label ?? "")

    try {
      await rotateMutation.mutateAsync({
        apiKey: apiVal,
        secretKey: secretVal,
        exchangeName: "binance_testnet",
        keyLabel: resolvedLabel.trim() || "Binance Testnet API credential",
        operation: "rotate",
      })
      setApiKey("")
      setSecretKey("")
      notifySuccess("Credentials updated", "Your Binance Testnet credentials have been successfully updated.")
      await credentialsQuery.refetch()
    } catch {
      // useRotateCredential already emits the sanitized failure toast.
    }
  }

  const status = binanceCredential?.status ?? "unknown"

  return (
    <GlassSurface className="grid gap-5 rounded-lg p-4 sm:p-5">
      <div className="flex min-w-0 items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <div className="active-pulse flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-primary/30 bg-primary/15 text-primary">
            <Database className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h2 className="text-lg font-semibold tracking-tight">API credentials</h2>
            <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
              Update your Binance Testnet API and Secret keys to enable live account queries and orders.
            </p>
          </div>
        </div>
        <Badge
          variant="outline"
          className={cn("capitalize mt-1 shrink-0", statusClass[status])}
        >
          {status}
        </Badge>
      </div>

      <div className="grid gap-4 md:grid-cols-3 items-start">
        <div className="grid gap-2 text-sm">
          <label className="font-medium" htmlFor={apiKeyId}>API Key</label>
          <Input
            id={apiKeyId}
            className="bg-background/70"
            type="text"
            value={apiKey}
            onChange={(event) => setApiKey(event.target.value)}
            autoComplete="off"
          />
        </div>
        <div className="grid gap-2 text-sm">
          <label className="font-medium" htmlFor={secretKeyId}>Secret Key</label>
          <Input
            id={secretKeyId}
            className="bg-background/70"
            type="password"
            value={secretKey}
            onChange={(event) => setSecretKey(event.target.value)}
            autoComplete="new-password"
          />
        </div>
        <div className="grid gap-2 text-sm">
          <label className="font-medium" htmlFor={keyLabelId}>Key Label</label>
          <Input
            id={keyLabelId}
            className="bg-background/70"
            type="text"
            value={keyLabel !== null ? keyLabel : (binanceCredential?.label ?? "")}
            onChange={(event) => setKeyLabel(event.target.value)}
            placeholder="Binance Testnet API credential"
          />
        </div>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-muted-foreground">
          API keys are securely transmitted to the credential backend and only masked values are kept in storage.
        </p>
        <div className="flex gap-2">
          {binanceCredential && (
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button
                  type="button"
                  variant="destructive"
                  className="interactive-lift w-fit"
                  disabled={deleteMutation.isPending}
                >
                  {deleteMutation.isPending ? "Disconnecting..." : "Disconnect"}
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent className="glass-surface glass-surface-strong border-white/15 bg-background/85 shadow-2xl glass-surface-danger border-destructive/30">
                <AlertDialogHeader>
                  <AlertDialogTitle>Disconnect credential</AlertDialogTitle>
                  <AlertDialogDescription>
                    Are you sure you want to disconnect your Binance Testnet API credentials? This action will permanently remove the credentials.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter className="bg-background/60">
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction
                    variant="destructive"
                    onClick={handleDisconnect}
                  >
                    Confirm
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          )}
          <Button
            type="button"
            className="interactive-lift w-fit"
            disabled={isSaving}
            onClick={handleUpdateCredentials}
          >
            {isSaving ? "Updating..." : "Update credentials"}
          </Button>
        </div>
      </div>
    </GlassSurface>
  )
}
