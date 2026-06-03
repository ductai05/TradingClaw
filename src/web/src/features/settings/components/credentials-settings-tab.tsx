import { Database, ShieldCheck } from "lucide-react"

import { GlassSurface } from "@/components/shared/glass-surface"
import { notifyCredentialAddUnavailable } from "@/components/shared/toast-events"
import {
  CredentialManagement,
} from "./credential-management"
import type { CredentialRecord } from "../credentials-api"
import { useCredentials, useDeleteCredential, useRotateCredential } from "../use-credentials"
import type { CredentialRotationValues } from "./credential-confirm-dialog"

export function CredentialsSettingsTab() {
  const credentialsQuery = useCredentials()
  const rotateMutation = useRotateCredential()
  const deleteMutation = useDeleteCredential()

  async function rotateCredential(
    credential: CredentialRecord,
    values: CredentialRotationValues,
  ) {
    await rotateMutation.mutateAsync({
      apiKey: values.apiKey,
      exchangeName: credential.exchangeName,
      keyLabel: values.keyLabel,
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
                Raw API keys remain hidden. Add Credential still uses the existing unavailable-flow toast.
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
        onAddCredential={notifyCredentialAddUnavailable}
        onDelete={deleteCredential}
        onRetry={() => void credentialsQuery.refetch()}
        onRotate={rotateCredential}
        operationError={
          rotateMutation.isError
            ? rotateMutation.error
            : deleteMutation.isError
              ? deleteMutation.error
              : null
        }
        rotatingExchangeName={
          rotateMutation.isPending ? rotateMutation.variables?.exchangeName : undefined
        }
      />
    </div>
  )
}
