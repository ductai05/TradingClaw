import { useId, useState, type FormEvent } from "react"
import { KeyRound, Plus } from "lucide-react"

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

export type CredentialExchangeName = "binance" | "binance_testnet"

export interface AddCredentialValues {
  apiKey: string
  exchangeName: CredentialExchangeName
  keyLabel?: string
  secretKey: string
}

interface AddCredentialDialogProps {
  loading?: boolean
  open: boolean
  onOpenChange: (open: boolean) => void
  onSubmit: (values: AddCredentialValues) => Promise<void> | void
}

const exchangeOptions: { label: string; value: CredentialExchangeName }[] = [
  { label: "Binance", value: "binance" },
  { label: "Binance Testnet", value: "binance_testnet" },
]

export function AddCredentialDialog({
  loading = false,
  open,
  onOpenChange,
  onSubmit,
}: AddCredentialDialogProps) {
  const apiKeyId = useId()
  const exchangeId = useId()
  const keyLabelId = useId()
  const secretKeyId = useId()
  const [apiKey, setApiKey] = useState("")
  const [exchangeName, setExchangeName] = useState<CredentialExchangeName>("binance")
  const [keyLabel, setKeyLabel] = useState("")
  const [secretKey, setSecretKey] = useState("")

  const canSubmit = Boolean(apiKey.trim() && secretKey.trim() && !loading)

  function resetForm() {
    setApiKey("")
    setExchangeName("binance")
    setKeyLabel("")
    setSecretKey("")
  }

  function handleOpenChange(nextOpen: boolean) {
    if (!nextOpen && !loading) resetForm()
    onOpenChange(nextOpen)
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!canSubmit) return

    try {
      await onSubmit({
        apiKey: apiKey.trim(),
        exchangeName,
        keyLabel: keyLabel.trim() || undefined,
        secretKey: secretKey.trim(),
      })
      resetForm()
      onOpenChange(false)
    } finally {
      setApiKey("")
      setSecretKey("")
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="glass-surface glass-surface-strong border-white/15 bg-background/90 shadow-2xl sm:max-w-md">
        <form className="grid gap-4" onSubmit={handleSubmit}>
          <DialogHeader>
            <div className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-primary/20 bg-primary/10">
              <KeyRound className="h-5 w-5 text-primary" aria-hidden="true" />
            </div>
            <DialogTitle>Add credential</DialogTitle>
            <DialogDescription>
              Save exchange credential metadata through the backend. Raw keys are never shown after submission.
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-3">
            <div className="grid gap-1.5">
              <Label htmlFor={exchangeId}>Exchange</Label>
              <select
                id={exchangeId}
                className="h-9 rounded-lg border border-input bg-background/70 px-3 text-sm outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50"
                disabled={loading}
                value={exchangeName}
                onChange={(event) =>
                  setExchangeName(event.target.value as CredentialExchangeName)
                }
              >
                {exchangeOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid gap-1.5">
              <Label htmlFor={apiKeyId}>API key</Label>
              <Input
                id={apiKeyId}
                autoComplete="new-password"
                disabled={loading}
                required
                type="text"
                value={apiKey}
                onChange={(event) => setApiKey(event.target.value)}
              />
            </div>

            <div className="grid gap-1.5">
              <Label htmlFor={secretKeyId}>Secret key</Label>
              <Input
                id={secretKeyId}
                autoComplete="new-password"
                disabled={loading}
                required
                type="password"
                value={secretKey}
                onChange={(event) => setSecretKey(event.target.value)}
              />
            </div>

            <div className="grid gap-1.5">
              <Label htmlFor={keyLabelId}>Key label</Label>
              <Input
                id={keyLabelId}
                disabled={loading}
                placeholder="Optional"
                value={keyLabel}
                onChange={(event) => setKeyLabel(event.target.value)}
              />
            </div>
          </div>

          <DialogFooter className="bg-background/60">
            <Button
              type="button"
              variant="outline"
              disabled={loading}
              onClick={() => handleOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={!canSubmit}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              {loading ? "Saving credential" : "Add credential"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
