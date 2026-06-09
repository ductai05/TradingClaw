import { KeyRound } from "lucide-react"

import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

interface CredentialStepProps {
  apiKey: string
  secretKey: string
  keyLabel: string
  apiKeyError?: string
  secretKeyError?: string
  onApiKeyChange: (value: string) => void
  onSecretKeyChange: (value: string) => void
  onKeyLabelChange: (value: string) => void
}

export function CredentialStep({
  apiKey,
  secretKey,
  keyLabel,
  apiKeyError,
  secretKeyError,
  onApiKeyChange,
  onSecretKeyChange,
  onKeyLabelChange,
}: CredentialStepProps) {
  return (
    <div className="grid gap-5">
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary">
          <KeyRound className="h-5 w-5" aria-hidden="true" />
        </div>
        <div className="grid gap-1">
          <h2 className="text-xl font-semibold tracking-normal">Add Binance Testnet Credential</h2>
          <p className="text-sm text-muted-foreground">
            Configure your first exchange credential to start paper trading. Raw keys are never shown after submission.
          </p>
        </div>
      </div>

      <div className="grid gap-4">
        <div className="grid gap-2">
          <Label htmlFor="onboarding-api-key">API Key</Label>
          <Input
            id="onboarding-api-key"
            autoComplete="new-password"
            value={apiKey}
            aria-invalid={Boolean(apiKeyError)}
            aria-describedby={apiKeyError ? "onboarding-api-key-error" : undefined}
            onChange={(event) => onApiKeyChange(event.target.value)}
          />
          {apiKeyError ? (
            <p id="onboarding-api-key-error" className="text-sm text-destructive">
              {apiKeyError}
            </p>
          ) : null}
        </div>

        <div className="grid gap-2">
          <Label htmlFor="onboarding-secret-key">Secret Key</Label>
          <Input
            id="onboarding-secret-key"
            type="password"
            autoComplete="new-password"
            value={secretKey}
            aria-invalid={Boolean(secretKeyError)}
            aria-describedby={secretKeyError ? "onboarding-secret-key-error" : undefined}
            onChange={(event) => onSecretKeyChange(event.target.value)}
          />
          {secretKeyError ? (
            <p id="onboarding-secret-key-error" className="text-sm text-destructive">
              {secretKeyError}
            </p>
          ) : null}
        </div>

        <div className="grid gap-2">
          <Label htmlFor="onboarding-key-label">Key Label</Label>
          <Input
            id="onboarding-key-label"
            value={keyLabel}
            placeholder="e.g. My Sandbox Key (Optional)"
            onChange={(event) => onKeyLabelChange(event.target.value)}
          />
        </div>
      </div>
    </div>
  )
}
