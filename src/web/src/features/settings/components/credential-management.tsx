import { useState } from "react"
import { KeyRound, RotateCcw, Trash2 } from "lucide-react"

import { Button } from "@/components/ui/button"
import type { CredentialDisplay } from "../types"

interface CredentialManagementProps {
  credentials: CredentialDisplay[]
}

export function CredentialManagement({ credentials }: CredentialManagementProps) {
  const [confirming, setConfirming] = useState<string | null>(null)

  return (
    <section className="grid gap-3 rounded-lg border border-border bg-card p-4">
      <h2 className="flex items-center gap-2 text-sm font-medium">
        <KeyRound className="h-4 w-4" aria-hidden="true" />
        Credentials
      </h2>
      {credentials.map((credential) => (
        <div
          key={credential.id}
          className="flex flex-col gap-3 rounded-lg border border-border bg-muted/30 p-3 sm:flex-row sm:items-center sm:justify-between"
        >
          <div>
            <div className="font-medium">{credential.label}</div>
            <div className="text-sm text-muted-foreground">{credential.maskedValue}</div>
          </div>
          <div className="flex gap-2">
            <Button type="button" variant="outline" size="sm">
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Rotate
            </Button>
            {confirming === credential.id ? (
              <Button type="button" variant="destructive" size="sm">
                Confirm delete
              </Button>
            ) : (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setConfirming(credential.id)}
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
                Delete
              </Button>
            )}
          </div>
        </div>
      ))}
    </section>
  )
}
