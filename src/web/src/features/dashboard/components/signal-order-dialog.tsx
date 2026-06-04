import { useState } from "react"
import { useMutation } from "@tanstack/react-query"
import { ShoppingCart } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { createSignalOrderPreview, type SignalOrderPreview, type TradingSignal } from "../signals-api"

interface SignalOrderDialogProps {
  onOpenChange: (open: boolean) => void
  open: boolean
  signal?: TradingSignal
}

export function SignalOrderDialog({ onOpenChange, open, signal }: SignalOrderDialogProps) {
  const [quantity, setQuantity] = useState("0.01")
  const [preview, setPreview] = useState<SignalOrderPreview | null>(null)
  const mutation = useMutation({
    mutationFn: () => createSignalOrderPreview(signal?.id ?? "", Number(quantity)),
    onSuccess: setPreview,
  })

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Sandbox order preview</DialogTitle>
        </DialogHeader>
        <div className="space-y-3 text-sm">
          <div className="grid grid-cols-2 gap-2 rounded-md border p-3">
            <span className="text-muted-foreground">Asset</span>
            <span className="font-medium">{signal?.asset_symbol ?? "-"}</span>
            <span className="text-muted-foreground">Direction</span>
            <span className="font-medium">{signal?.direction ?? "-"}</span>
          </div>
          <Input
            min="0"
            step="0.0001"
            type="number"
            value={quantity}
            onChange={(event) => setQuantity(event.target.value)}
          />
          {mutation.isError ? (
            <p className="text-sm text-destructive">Preview failed. Check credentials and retry.</p>
          ) : null}
          {preview ? (
            <p className="rounded-md border bg-muted/30 p-3 text-xs text-muted-foreground">
              {preview.warning}
            </p>
          ) : null}
        </div>
        <DialogFooter>
          <Button
            disabled={!signal || mutation.isPending || Number(quantity) <= 0}
            onClick={() => mutation.mutate()}
          >
            <ShoppingCart className="mr-2 h-4 w-4" />
            Preview sandbox order
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
