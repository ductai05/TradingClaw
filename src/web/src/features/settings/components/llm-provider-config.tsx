import { useState, type FormEvent } from "react"
import { Brain, CircleAlert, FlaskConical, Save } from "lucide-react"

import { GlassSurface } from "@/components/shared/glass-surface"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  getModelsForProvider,
  getProvider,
  LLM_PROVIDERS,
  saveLLMProviderCredential,
  type LLMProviderConfigValues,
  type LLMProviderCredentialSaveResult,
  type LLMProviderId,
} from "../llm-api"

interface LLMProviderConfigProps {
  onSave?: (values: LLMProviderConfigValues) => Promise<LLMProviderCredentialSaveResult>
}

export function LLMProviderConfig({ onSave = saveLLMProviderCredential }: LLMProviderConfigProps) {
  const [provider, setProvider] = useState<LLMProviderId>("openai")
  const [model, setModel] = useState(getModelsForProvider("openai")[0])
  const [apiKey, setApiKey] = useState("")
  const [temperature, setTemperature] = useState(0.4)
  const [maxTokens, setMaxTokens] = useState(1024)
  const [status, setStatus] = useState<LLMProviderCredentialSaveResult | null>(null)
  const [saving, setSaving] = useState(false)

  function updateProvider(nextProvider: LLMProviderId) {
    setProvider(nextProvider)
    setModel(getModelsForProvider(nextProvider)[0])
    setStatus(null)
  }

  async function submitProviderConfig(event?: FormEvent<HTMLFormElement>) {
    event?.preventDefault()
    setSaving(true)
    try {
      const result = await onSave({
        apiKey,
        keyLabel: `${getProvider(provider).label} LLM settings`,
        maxTokens,
        model,
        provider,
        temperature,
      })
      setStatus(result)
    } catch {
      setStatus({
        attemptedEndpoint: `/credentials/${provider}`,
        message: "Provider credential save failed without exposing the key.",
        provider,
        status: "error",
      })
    } finally {
      setApiKey("")
      setSaving(false)
    }
  }

  return (
    <GlassSurface className="grid gap-4 p-4" variant="strong">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="flex items-center gap-2 text-sm font-semibold">
            <Brain className="h-4 w-4 text-primary" aria-hidden="true" />
            Provider Configuration
          </h2>
          <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
            Configure local LLM defaults. Current backend credential validation accepts exchange providers only.
          </p>
        </div>
        <Badge variant="outline" className="border-amber-500/30 bg-amber-500/10 text-amber-300">
          Mock-only secrets
        </Badge>
      </div>

      <form className="grid gap-4" onSubmit={(event) => void submitProviderConfig(event)}>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="grid gap-2">
          <Label htmlFor="llm-provider">Provider</Label>
          <select
            id="llm-provider"
            className="h-8 rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30"
            value={provider}
            onChange={(event) => updateProvider(event.target.value as LLMProviderId)}
          >
            {LLM_PROVIDERS.map((item) => (
              <option key={item.id} value={item.id}>
                {item.label}
              </option>
            ))}
          </select>
        </div>

        <div className="grid gap-2">
          <Label htmlFor="llm-model">Model</Label>
          <select
            id="llm-model"
            className="h-8 rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30"
            value={model}
            onChange={(event) => setModel(event.target.value)}
          >
            {getModelsForProvider(provider).map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </div>

        <div className="grid gap-2">
          <Label htmlFor="llm-api-key">API key</Label>
          <Input
            id="llm-api-key"
            autoComplete="off"
            placeholder="Paste provider key"
            type="password"
            value={apiKey}
            onChange={(event) => setApiKey(event.target.value)}
          />
        </div>

        <div className="grid gap-2">
          <Label htmlFor="llm-max-tokens">Max tokens</Label>
          <Input
            id="llm-max-tokens"
            min={1}
            type="number"
            value={maxTokens}
            onChange={(event) => setMaxTokens(Math.max(1, Number(event.target.value) || 1))}
          />
        </div>

        <div className="grid gap-2 md:col-span-2">
          <div className="flex items-center justify-between gap-3">
            <Label htmlFor="llm-temperature">Temperature</Label>
            <span className="text-sm tabular-nums text-muted-foreground">{temperature.toFixed(1)}</span>
          </div>
          <Input
            id="llm-temperature"
            max={2}
            min={0}
            step={0.1}
            type="range"
            value={temperature}
            onChange={(event) => setTemperature(Number(event.target.value))}
          />
        </div>
      </div>

      {status ? (
        <div
          role="status"
          className="flex items-start gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-sm text-amber-800 dark:text-amber-200"
        >
          <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
            {status.status === "unsupported" ? "Backend credential gap: " : null}
            {status.message}
          </span>
        </div>
      ) : null}

      <p className="text-xs text-muted-foreground">
        Connection testing requires a future backend endpoint.
      </p>

      <div className="flex flex-wrap gap-2">
        <Button type="submit" className="interactive-lift" disabled={!apiKey || saving}>
          <Save className="h-4 w-4" aria-hidden="true" />
          {saving ? "Saving" : "Save / Update"}
        </Button>
        <Button type="button" variant="outline" disabled>
          <FlaskConical className="h-4 w-4" aria-hidden="true" />
          Test Connection
        </Button>
      </div>
      </form>
    </GlassSurface>
  )
}
