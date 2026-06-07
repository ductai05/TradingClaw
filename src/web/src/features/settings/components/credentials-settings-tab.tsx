import { useState } from "react"
import { Database, ShieldCheck } from "lucide-react"

import { GlassSurface } from "@/components/shared/glass-surface"
import { AddCredentialDialog, type AddCredentialValues } from "./add-credential-dialog"
import {
  CredentialManagement,
} from "./credential-management"
import type { CredentialRecord } from "../credentials-api"
import { useCredentials, useDeleteCredential, useRotateCredential, useValidateCredential } from "../use-credentials"
import type { CredentialRotationValues } from "./credential-confirm-dialog"

export function CredentialsSettingsTab() {
  const [addDialogOpen, setAddDialogOpen] = useState(false)
  const credentialsQuery = useCredentials()
  const rotateMutation = useRotateCredential()
  const deleteMutation = useDeleteCredential()
  const validateMutation = useValidateCredential()
  const [isValidating, setIsValidating] = useState(false)

  async function handleRefresh() {
    setIsValidating(true)
    try {
      const currentCredentials = credentialsQuery.data ?? []
      await Promise.all(
        currentCredentials.map((c) => validateMutation.mutateAsync(c.exchangeName))
      )
    } catch (err) {
      console.error("Failed to validate credentials on refresh:", err)
    } finally {
      await credentialsQuery.refetch()
      setIsValidating(false)
    }
  }

  async function addCredential(values: AddCredentialValues) {
    await rotateMutation.mutateAsync({
      apiKey: values.apiKey,
      exchangeName: values.exchangeName,
      keyLabel: values.keyLabel,
      operation: "add",
      secretKey: values.secretKey,
    })
  }

  async function rotateCredential(
    credential: CredentialRecord,
    values: CredentialRotationValues,
  ) {
    await rotateMutation.mutateAsync({
      apiKey: values.apiKey,
      exchangeName: credential.exchangeName,
      keyLabel: values.keyLabel,
      operation: "rotate",
      secretKey: values.secretKey,
    })
  }

  async function deleteCredential(credential: CredentialRecord) {
    await deleteMutation.mutateAsync(credential.exchangeName)
  }

  return (
    <div className="grid gap-4">
      <div className="grid gap-3 md:grid-cols-2">
        <GlassSurface className="rounded-lg p-4" variant="subtle">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-primary/25 bg-primary/10 text-primary">
              <Database className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h2 className="text-sm font-semibold">Credential storage</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Existing rows stay backed by the credential API and shared query cache.
              </p>
            </div>
          </div>
        </GlassSurface>
        <GlassSurface className="rounded-lg p-4" variant="subtle">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-emerald-500/25 bg-emerald-500/10 text-emerald-300">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h2 className="text-sm font-semibold">Masked secrets only</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Raw API keys remain hidden. Add Credential opens a short-lived secure dialog.
              </p>
            </div>
          </div>
        </GlassSurface>
      </div>

      <CredentialManagement
        credentials={credentialsQuery.data ?? []}
        deletingExchangeName={
          deleteMutation.isPending ? deleteMutation.variables : undefined
        }
        error={credentialsQuery.isError ? credentialsQuery.error : null}
        isLoading={credentialsQuery.isPending}
        onAddCredential={() => setAddDialogOpen(true)}
        onDelete={deleteCredential}
        onRetry={handleRefresh}
        onRotate={rotateCredential}
        isValidating={isValidating || validateMutation.isPending}
        operationError={
          rotateMutation.isError && rotateMutation.variables?.operation !== "add"
            ? rotateMutation.error
            : deleteMutation.isError
              ? deleteMutation.error
              : null
        }
        rotatingExchangeName={
          rotateMutation.isPending && rotateMutation.variables?.operation !== "add"
            ? rotateMutation.variables?.exchangeName
            : undefined
        }
      />

      <AddCredentialDialog
        loading={rotateMutation.isPending && rotateMutation.variables?.operation === "add"}
        open={addDialogOpen}
        onOpenChange={(open) => {
          if (!rotateMutation.isPending) setAddDialogOpen(open)
        }}
        onSubmit={addCredential}
      />
    </div>
  )
}
