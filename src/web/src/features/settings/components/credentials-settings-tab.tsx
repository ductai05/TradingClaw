import { useState } from "react"
import { KeyRound } from "lucide-react"

import { GlassSurface } from "@/components/shared/glass-surface"
import { AddCredentialDialog, type AddCredentialValues } from "./add-credential-dialog"
import {
  CredentialManagement,
} from "./credential-management"
import type { CredentialRecord } from "../credentials-api"
import { useCredentials, useDeleteCredential, useRotateCredential } from "../use-credentials"
import type { CredentialRotationValues } from "./credential-confirm-dialog"

export function CredentialsSettingsTab() {
  const [addDialogOpen, setAddDialogOpen] = useState(false)
  const credentialsQuery = useCredentials()
  const rotateMutation = useRotateCredential()
  const deleteMutation = useDeleteCredential()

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
      <GlassSurface className="flex flex-col gap-2 rounded-lg p-4" variant="subtle">
        <div className="flex items-center gap-2 text-sm font-semibold">
          <KeyRound className="h-4 w-4 text-primary" aria-hidden="true" />
          API Credentials
        </div>
        <p className="max-w-2xl text-sm text-muted-foreground">
          Manage masked exchange credential metadata through the backend credential API.
          Rotation requires replacement key values and never displays existing raw secrets.
        </p>
      </GlassSurface>

      <CredentialManagement
        credentials={credentialsQuery.data ?? []}
        deletingExchangeName={
          deleteMutation.isPending ? deleteMutation.variables : undefined
        }
        error={credentialsQuery.isError ? credentialsQuery.error : null}
        isLoading={credentialsQuery.isPending}
        onAddCredential={() => setAddDialogOpen(true)}
        onDelete={deleteCredential}
        onRetry={() => void credentialsQuery.refetch()}
        onRotate={rotateCredential}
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
