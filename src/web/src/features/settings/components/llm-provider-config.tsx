import { useState, type FormEvent } from "react"
import { Brain, CheckCircle2, CircleAlert, FlaskConical, Loader2, Save, ShieldCheck, XCircle } from "lucide-react"

import { GlassSurface } from "@/components/shared/glass-surface"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  LLM_PROVIDER_BACKEND_CONTRACT,
  OPENAI_COMPATIBLE_API_TYPE,
  saveLLMProviderConfiguration,
  testLLMProviderConnection,
  toSafeProviderConfigPayload,
  validateOpenAICompatibleProviderConfig,
  type LLMProviderBackendContract,
  type LLMProviderConfigDraft,
  type LLMProviderConfigurationResult,
  type LLMProviderConnectionStatus,
  type LLMProviderSafeConfigPayload,
  type LLMProviderValidationErrors,
} from "../llm-api"

interface LLMProviderConfigProps {
  backendContract?: LLMProviderBackendContract
  onSave?: (values: LLMProviderSafeConfigPayload) => Promise<LLMProviderConfigurationResult>
  onTestConnection?: (values: LLMProviderConfigDraft) => Promise<LLMProviderConfigurationResult>
}

interface ProviderStatusState {
  message: string
  status: LLMProviderConnectionStatus
}

const initialStatus: ProviderStatusState = {
  message: "Unsaved changes. Provider settings have not been sent to a backend contract.",
  status: "unsaved",
}

function statusLabel(status: LLMProviderConnectionStatus) {
  switch (status) {
    case "backend-contract-unavailable":
      return "Contract gap"
    case "connected":
      return "Connected"
    case "error":
      return "Error"
    case "invalid":
      return "Invalid"
    case "saved":
      return "Saved"
    case "testing":
      return "Testing"
    case "unsaved":
      return "Unsaved"
  }
}

function statusBadgeClass(status: LLMProviderConnectionStatus) {
  if (status === "connected" || status === "saved") {
    return "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-200"
  }

  if (status === "invalid" || status === "error") {
    return "border-destructive/30 bg-destructive/10 text-destructive"
  }

  return "border-amber-500/30 bg-amber-500/10 text-amber-800 dark:text-amber-200"
}

function StatusIcon({ status }: { status: LLMProviderConnectionStatus }) {
  if (status === "connected" || status === "saved") {
    return <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
  }

  if (status === "testing") {
    return <Loader2 className="mt-0.5 h-4 w-4 shrink-0 animate-spin" aria-hidden="true" />
  }

  if (status === "invalid" || status === "error") {
    return <XCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
  }

  return <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
}

export function LLMProviderConfig({
  backendContract = LLM_PROVIDER_BACKEND_CONTRACT,
  onSave = saveLLMProviderConfiguration,
  onTestConnection = testLLMProviderConnection,
}: LLMProviderConfigProps) {
  const [displayName, setDisplayName] = useState("TradingClaw assistant")
  const [baseUrl, setBaseUrl] = useState("")
  const [apiKey, setApiKey] = useState("")
  const [modelId, setModelId] = useState("gpt-4o-mini")
  const [maxTokens, setMaxTokens] = useState(1024)
  const [temperature, setTemperature] = useState(0.4)
  const [errors, setErrors] = useState<LLMProviderValidationErrors>({})
  const [status, setStatus] = useState<ProviderStatusState>(
    backendContract.supported ? initialStatus : { message: backendContract.message, status: "backend-contract-unavailable" },
  )
  const [saving, setSaving] = useState(false)
  const [testing, setTesting] = useState(false)

  function markUnsaved() {
    setErrors({})
    setStatus(initialStatus)
  }

  function draftValues(): LLMProviderConfigDraft {
    return {
      apiKey,
      apiType: OPENAI_COMPATIBLE_API_TYPE,
      baseUrl,
      displayName,
      maxTokens,
      modelId,
      temperature,
    }
  }

  function validateDraft() {
    const result = validateOpenAICompatibleProviderConfig(draftValues())
    setErrors(result.errors)

    if (!result.valid) {
      setStatus({
        message: "Invalid configuration. Fix the highlighted fields before saving or testing.",
        status: "invalid",
      })
    }

    return result.valid
  }

  async function submitProviderConfig(event?: FormEvent<HTMLFormElement>) {
    event?.preventDefault()

    if (!validateDraft()) return

    setSaving(true)
    try {
      const result = await onSave(toSafeProviderConfigPayload(draftValues()))
      setStatus({
        message: result.message,
        status: result.status,
      })
    } catch {
      setStatus({
        message: "Provider configuration save failed without exposing the key.",
        status: "error",
      })
    } finally {
      setApiKey("")
      setSaving(false)
    }
  }

  async function runConnectionTest() {
    if (!backendContract.testConnectionSupported) return
    if (!validateDraft()) return

    setTesting(true)
    setStatus({
      message: "Testing provider connection through the backend contract.",
      status: "testing",
    })

    try {
      const result = await onTestConnection(draftValues())
      setStatus({
        message: result.message,
        status: result.status,
      })
    } catch {
      setStatus({
        message: "Provider connection test failed without exposing the key.",
        status: "error",
      })
    } finally {
      setTesting(false)
    }
  }

  const testDisabled = !backendContract.testConnectionSupported || testing || saving || !apiKey.trim()

  return (
    <GlassSurface className="grid gap-5 p-4" variant="strong">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="flex items-center gap-2 text-sm font-semibold">
            <Brain className="h-4 w-4 text-primary" aria-hidden="true" />
            Provider Configuration
          </h2>
          <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
            Configure an OpenAI-compatible provider for future backend-mediated AI features.
          </p>
        </div>
        <Badge variant="outline" className={statusBadgeClass(status.status)}>
          {statusLabel(status.status)}
        </Badge>
      </div>

      <div className="grid gap-2 rounded-lg border border-border/70 bg-muted/20 p-3 text-sm text-muted-foreground">
        <p className="flex items-start gap-2">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
          API key is sensitive. Phase B2 keeps it in form state only and clears it after save.
        </p>
        <p>Provider must be OpenAI-compatible. Direct browser calls to third-party providers remain disabled.</p>
        <p>Connection testing requires backend support for server-side validation.</p>
      </div>

      <form className="grid gap-4" noValidate onSubmit={(event) => void submitProviderConfig(event)}>
        <div className="grid gap-4 md:grid-cols-2">
          <div className="grid gap-2">
            <Label htmlFor="llm-provider-display-name">Provider display name</Label>
            <Input
              id="llm-provider-display-name"
              aria-describedby={errors.displayName ? "llm-provider-display-name-error" : undefined}
              aria-invalid={Boolean(errors.displayName)}
              value={displayName}
              onChange={(event) => {
                setDisplayName(event.target.value)
                markUnsaved()
              }}
            />
            {errors.displayName ? (
              <p id="llm-provider-display-name-error" role="alert" className="text-xs text-destructive">
                {errors.displayName}
              </p>
            ) : null}
          </div>

          <div className="grid gap-2">
            <Label htmlFor="llm-api-type">API type</Label>
            <Input id="llm-api-type" readOnly value="OpenAI-compatible" />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="llm-base-url">Base URL / endpoint URL</Label>
            <Input
              id="llm-base-url"
              aria-describedby={errors.baseUrl ? "llm-base-url-error" : "llm-base-url-help"}
              aria-invalid={Boolean(errors.baseUrl)}
              inputMode="url"
              placeholder="https://provider.example/v1"
              value={baseUrl}
              onChange={(event) => {
                setBaseUrl(event.target.value)
                markUnsaved()
              }}
            />
            {errors.baseUrl ? (
              <p id="llm-base-url-error" role="alert" className="text-xs text-destructive">
                {errors.baseUrl}
              </p>
            ) : (
              <p id="llm-base-url-help" className="text-xs text-muted-foreground">
                Use the provider base URL that exposes OpenAI-compatible chat/completions behavior.
              </p>
            )}
          </div>

          <div className="grid gap-2">
            <Label htmlFor="llm-api-key">API key</Label>
            <Input
              id="llm-api-key"
              aria-describedby={errors.apiKey ? "llm-api-key-error" : "llm-api-key-help"}
              aria-invalid={Boolean(errors.apiKey)}
              autoComplete="new-password"
              placeholder="Provider API key"
              type="password"
              value={apiKey}
              onChange={(event) => {
                setApiKey(event.target.value)
                markUnsaved()
              }}
            />
            {errors.apiKey ? (
              <p id="llm-api-key-error" role="alert" className="text-xs text-destructive">
                {errors.apiKey}
              </p>
            ) : (
              <p id="llm-api-key-help" className="text-xs text-muted-foreground">
                The key is never stored in browser storage by this screen.
              </p>
            )}
          </div>

          <div className="grid gap-2">
            <Label htmlFor="llm-model-id">Model id</Label>
            <Input
              id="llm-model-id"
              aria-describedby={errors.modelId ? "llm-model-id-error" : undefined}
              aria-invalid={Boolean(errors.modelId)}
              value={modelId}
              onChange={(event) => {
                setModelId(event.target.value)
                markUnsaved()
              }}
            />
            {errors.modelId ? (
              <p id="llm-model-id-error" role="alert" className="text-xs text-destructive">
                {errors.modelId}
              </p>
            ) : null}
          </div>

          <div className="grid gap-2">
            <Label htmlFor="llm-max-tokens">Max tokens</Label>
            <Input
              id="llm-max-tokens"
              aria-describedby={errors.maxTokens ? "llm-max-tokens-error" : undefined}
              aria-invalid={Boolean(errors.maxTokens)}
              min={1}
              type="number"
              value={maxTokens}
              onChange={(event) => {
                setMaxTokens(Number(event.target.value))
                markUnsaved()
              }}
            />
            {errors.maxTokens ? (
              <p id="llm-max-tokens-error" role="alert" className="text-xs text-destructive">
                {errors.maxTokens}
              </p>
            ) : null}
          </div>

          <div className="grid gap-2 md:col-span-2">
            <div className="flex items-center justify-between gap-3">
              <Label htmlFor="llm-temperature">Temperature</Label>
              <span className="text-sm tabular-nums text-muted-foreground">{temperature.toFixed(1)}</span>
            </div>
            <Input
              id="llm-temperature"
              aria-describedby={errors.temperature ? "llm-temperature-error" : undefined}
              aria-invalid={Boolean(errors.temperature)}
              max={2}
              min={0}
              step={0.1}
              type="number"
              value={temperature}
              onChange={(event) => {
                setTemperature(Number(event.target.value))
                markUnsaved()
              }}
            />
            {errors.temperature ? (
              <p id="llm-temperature-error" role="alert" className="text-xs text-destructive">
                {errors.temperature}
              </p>
            ) : null}
          </div>
        </div>

        <div
          role={status.status === "invalid" || status.status === "error" ? "alert" : "status"}
          className={`flex items-start gap-2 rounded-lg border px-3 py-2 text-sm ${statusBadgeClass(status.status)}`}
        >
          <StatusIcon status={status.status} />
          <span>{status.message}</span>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button type="submit" className="interactive-lift" disabled={saving || testing}>
            {saving ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Save className="h-4 w-4" aria-hidden="true" />}
            {saving ? "Saving" : "Save Provider"}
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={testDisabled}
            title={
              backendContract.testConnectionSupported
                ? "Test provider connection through the backend."
                : "Backend provider test-connection contract is unavailable."
            }
            onClick={() => void runConnectionTest()}
          >
            {testing ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <FlaskConical className="h-4 w-4" aria-hidden="true" />
            )}
            Test Connection
          </Button>
        </div>
      </form>
    </GlassSurface>
  )
}
