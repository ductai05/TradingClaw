import { useEffect, useMemo, useState, type FormEvent } from "react"
import { AlertTriangle, CheckCircle2, Loader2 } from "lucide-react"

import { notifyError, notifyInfo } from "@/components/shared/toast-events"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { useCredentials, useValidateCredential } from "@/features/settings/use-credentials"
import type { CredentialRecord, CredentialStatus } from "@/features/settings/credentials-api"
import { cn } from "@/lib/utils"
import { useSelectedAssetSummary } from "../hooks/use-market-data"
import {
  usePlaceSandboxOrder,
  useSandboxBalances,
  useSandboxOrderDetail,
  useSandboxOrderHistory,
} from "../hooks/use-sandbox"
import { extractRiskAlert } from "../sandbox-api"
import type { RiskAlert, SandboxOrderRequest } from "../types"

const RISK_FLAG_LABEL: Record<string, string> = {
  fomo: "FOMO",
  revenge: "Revenge",
  behavioral: "Behavioral",
}

interface OrderPanelProps {
  symbol: string
}

const statusClass: Record<CredentialStatus, string> = {
  unknown: "border-muted-foreground/30 text-muted-foreground",
  connected: "border-emerald-500/30 text-emerald-300",
  invalid: "border-destructive/30 text-destructive",
  timeout: "border-amber-500/30 text-amber-300",
  insufficient_permission: "border-amber-500/30 text-amber-300",
  disabled: "border-muted-foreground/30 text-muted-foreground",
  error: "border-destructive/30 text-destructive",
  disconnected: "border-muted-foreground/30 text-muted-foreground",
  pending: "border-amber-500/30 text-amber-300",
}

function numericValue(value: string | undefined) {
  const parsed = Number(value ?? 0)
  return Number.isFinite(parsed) ? parsed : 0
}

function formatBalance(value: string | undefined, digits = 6) {
  return numericValue(value).toLocaleString("en-US", { maximumFractionDigits: digits })
}

function isTradableCredential(credential: CredentialRecord | undefined) {
  return Boolean(
    credential?.enabled &&
    (credential.status === "connected" || credential.status === "unknown")
  )
}

function credentialBlockReason(credential: CredentialRecord | undefined) {
  if (!credential) return "Add a Binance Testnet credential before placing sandbox orders."
  if (!credential.enabled || credential.status === "disabled") {
    return "Selected credential is disabled and cannot be used for sandbox orders."
  }
  if (credential.status !== "connected" && credential.status !== "unknown") {
    return `Selected credential is ${credential.status}.`
  }
  return null
}

export function OrderPanel({ symbol }: OrderPanelProps) {
  const credentialsQuery = useCredentials()
  const validateMutation = useValidateCredential()
  const selectedExchange = "binance_testnet"

  const credentials = useMemo(
    () => credentialsQuery.data?.filter((credential) => credential.exchangeName.includes("binance")) ?? [],
    [credentialsQuery.data],
  )
  const selectedCredential =
    credentials.find((credential) => credential.exchangeName === selectedExchange) ?? credentials[0]

  const isConnected = selectedCredential?.status === "connected"
  const {
    data: balances,
    isLoading: loadingBalances,
    refetch: refetchBalances,
    isError: balanceError,
  } = useSandboxBalances({
    enabled: isConnected,
    refetchInterval: isConnected ? 15000 : undefined,
  })

  const hasCachedBalances = !!balances && balances.length > 0
  const isPendingValidation = validateMutation.isPending

  const isAnyLoading =
    !hasCachedBalances &&
    !balanceError &&
    (credentialsQuery.isLoading || isPendingValidation || (loadingBalances && isConnected))

  const showDash = !isAnyLoading && (!isConnected || balanceError)

  // Trigger validation on credential switch / mount with a 500ms debounce
  useEffect(() => {
    if (!selectedExchange) return

    const timer = setTimeout(async () => {
      try {
        await validateMutation.mutateAsync(selectedExchange)
      } catch {
        // Validation state is surfaced through the credential query and order form state.
      } finally {
        void refetchBalances()
      }
    }, 500)

    return () => clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedExchange])

  const { selectedAsset } = useSelectedAssetSummary(symbol)
  const basePrecision = useMemo(() => {
    const stepSize = selectedAsset?.tradingRules?.stepSize
    if (!stepSize) return 5
    const parts = stepSize.split(".")
    if (parts.length < 2) return 0
    const decimals = parts[1].replace(/0+$/, "")
    return decimals.length
  }, [selectedAsset?.tradingRules?.stepSize])

  const orderHistory = useSandboxOrderHistory(symbol)
  const { mutate: placeOrder, isPending } = usePlaceSandboxOrder()
  const [side, setSide] = useState<"BUY" | "SELL">("BUY")
  const [type, setType] = useState<"MARKET" | "LIMIT">("MARKET")
  const [quantity, setQuantity] = useState("")
  const [price, setPrice] = useState("")
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null)
  const [formError, setFormError] = useState<string | null>(null)
  const [riskAlert, setRiskAlert] = useState<RiskAlert | null>(null)
  const [pendingPayload, setPendingPayload] = useState<SandboxOrderRequest | null>(null)

  const baseAsset = symbol.replace(/USDT$/i, "")
  const quoteBalance = balances?.find((balance) => balance.asset === "USDT")?.free ?? "0"
  const baseBalance = balances?.find((balance) => balance.asset === baseAsset)?.free ?? "0"
  const availableBalance = side === "BUY" ? quoteBalance : baseBalance
  const availableAsset = side === "BUY" ? "USDT" : baseAsset
  const activeOrderId = selectedOrderId ?? orderHistory.data?.orders[0]?.id ?? null
  const blockReason = credentialBlockReason(selectedCredential)
  const selectedOrder = useSandboxOrderDetail(activeOrderId)

  function handlePercentClick(percent: number) {
    const amount = numericValue(availableBalance) * percent
    if (!amount) return
    setQuantity(amount.toFixed(side === "BUY" ? 2 : basePrecision))
  }

  function validateForm() {
    const amount = numericValue(quantity)
    if (blockReason) return blockReason
    if (amount <= 0) return "Enter a positive amount."
    if (type === "LIMIT" && numericValue(price) <= 0) return "Enter a positive limit price."
    return null
  }

  function submitOrder(payload: SandboxOrderRequest) {
    placeOrder(payload, {
      onSuccess: (res) => {
        notifyInfo(
          `Sandbox order ${res.status}`,
          `${res.side} ${res.executedQty || quantity} ${symbol} ${res.price ? `at ${res.price}` : ""}`,
        )
        setQuantity("")
        setPrice("")
        setFormError(null)
        setRiskAlert(null)
        setPendingPayload(null)
      },
      onError: (err: Error) => {
        const alert = extractRiskAlert(err)
        if (alert) {
          // Behavioral risk gate — surface a confirm modal instead of an error.
          setRiskAlert(alert)
          setPendingPayload(payload)
          setFormError(null)
          return
        }
        const message = err.message || "Failed to place order."
        setFormError(message)
        notifyError("Failed to place order", message)
      },
    })
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    const validation = validateForm()
    setFormError(validation)
    if (validation) return

    const payload: SandboxOrderRequest = {
      side,
      symbol,
      type,
    }

    if (type === "LIMIT") {
      payload.quantity = quantity
      payload.price = price
      payload.time_in_force = "GTC"
    } else if (side === "BUY") {
      payload.quote_order_qty = quantity
    } else {
      payload.quantity = quantity
    }

    submitOrder(payload)
  }

  function handleConfirmRisk() {
    if (!pendingPayload) return
    submitOrder({ ...pendingPayload, confirmed: true })
  }

  function handleCancelRisk() {
    setRiskAlert(null)
    setPendingPayload(null)
  }

  return (
    <div className="grid h-full min-h-[620px] grid-rows-[auto_minmax(0,1fr)] overflow-hidden bg-card/40">
      <div className="border-b border-border/70 p-4">
        <div className="mb-3 flex items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold">Order ticket</h3>
          </div>
          <Badge
            variant="outline"
            className={cn(
              "capitalize",
              selectedCredential ? statusClass[selectedCredential.status] : statusClass.unknown,
            )}
          >
            {selectedCredential?.status ?? "unknown"}
          </Badge>
        </div>

        <div className="grid gap-3">
          <div className="grid grid-cols-2 gap-2 text-xs">
            <BalanceBox
              label="USDT balance"
              loading={isAnyLoading}
              value={showDash ? "-" : `${formatBalance(quoteBalance, 2)} USDT`}
            />
            <BalanceBox
              label={`${baseAsset} balance`}
              loading={isAnyLoading}
              value={showDash ? "-" : `${formatBalance(baseBalance, 6)} ${baseAsset}`}
            />
          </div>
        </div>
      </div>

      <div className="min-h-0 overflow-y-auto p-4">
        <form onSubmit={handleSubmit} className="grid gap-4">
          <div className="grid grid-cols-2 gap-1 rounded-lg bg-muted/60 p-1">
            {(["BUY", "SELL"] as const).map((nextSide) => (
              <button
                key={nextSide}
                type="button"
                className={cn(
                  "rounded-md px-3 py-2 text-xs font-semibold transition focus:outline-none focus:ring-2 focus:ring-ring",
                  side === nextSide
                    ? nextSide === "BUY"
                      ? "bg-emerald-500 text-white"
                      : "bg-rose-500 text-white"
                    : "text-muted-foreground hover:text-foreground",
                )}
                onClick={() => setSide(nextSide)}
              >
                {nextSide}
              </button>
            ))}
          </div>

          <fieldset className="flex items-center gap-4 text-sm">
            <legend className="sr-only">Order type</legend>
            {(["MARKET", "LIMIT"] as const).map((nextType) => (
              <label key={nextType} className="flex cursor-pointer items-center gap-2">
                <input
                  type="radio"
                  name="orderType"
                  checked={type === nextType}
                  onChange={() => setType(nextType)}
                  className="accent-primary"
                />
                {nextType[0] + nextType.slice(1).toLowerCase()}
              </label>
            ))}
          </fieldset>

          <div className="flex justify-between text-xs text-muted-foreground">
            <span>Available</span>
            <span>
              {isAnyLoading ? "Loading..." : showDash ? "-" : `${formatBalance(availableBalance)} ${availableAsset}`}
            </span>
          </div>

          {type === "LIMIT" ? (
            <label className="grid gap-1 text-xs text-muted-foreground">
              Price (USDT)
              <input
                type="number"
                step="0.01"
                min="0"
                value={price}
                onChange={(event) => setPrice(event.target.value)}
                className="h-10 rounded-md border border-border bg-background px-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                placeholder="0.00"
                required
              />
            </label>
          ) : null}

          <label className="grid gap-1 text-xs text-muted-foreground">
            {type === "MARKET" && side === "BUY" ? "Amount (USDT)" : `Quantity (${baseAsset})`}
            <input
              type="number"
              step={type === "MARKET" && side === "BUY" ? "0.01" : "0.000001"}
              min="0"
              value={quantity}
              onChange={(event) => setQuantity(event.target.value)}
              className="h-10 rounded-md border border-border bg-background px-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              placeholder="0.00"
              required
            />
          </label>

          <div className="grid grid-cols-4 gap-1">
            {[0.25, 0.5, 0.75, 1].map((pct) => (
              <button
                key={pct}
                type="button"
                onClick={() => handlePercentClick(pct)}
                className="rounded-md bg-muted/60 px-2 py-1.5 text-[11px] text-muted-foreground transition hover:bg-muted hover:text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              >
                {pct * 100}%
              </button>
            ))}
          </div>

          {formError ? (
            <p
              role="alert"
              className="flex items-center gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive"
            >
              <AlertTriangle className="h-4 w-4" aria-hidden="true" />
              {formError}
            </p>
          ) : blockReason ? (
            <p className="flex items-center gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-sm text-amber-300">
              <AlertTriangle className="h-4 w-4" aria-hidden="true" />
              {blockReason}
            </p>
          ) : null}

          <Button
            type="submit"
            data-testid="order-submit-btn"
            className={cn(
              "w-full",
              side === "BUY"
                ? "bg-emerald-500 text-white hover:bg-emerald-600"
                : "bg-rose-500 text-white hover:bg-rose-600",
            )}
            disabled={isPending || !quantity || !isTradableCredential(selectedCredential)}
          >
            {isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" /> : null}
            {side === "BUY" ? "Buy" : "Sell"} {baseAsset}
          </Button>
        </form>

        {riskAlert ? (
          <RiskAlertModal
            alert={riskAlert}
            pending={isPending}
            onConfirm={handleConfirmRisk}
            onCancel={handleCancelRisk}
          />
        ) : null}

        <section className="mt-5 grid gap-3">
          <div className="flex items-center justify-between gap-2">
            <h4 className="text-sm font-semibold">Order history</h4>
          </div>
          {orderHistory.isLoading ? <PanelState text="Loading persisted sandbox orders..." /> : null}
          {orderHistory.isError ? (
            <PanelState
              tone="error"
              text="Order history unavailable. Apply migration 005 and confirm backend order history is reachable."
            />
          ) : null}
          {!orderHistory.isLoading && !orderHistory.isError ? (
            <div className="grid gap-2">
              {orderHistory.data?.orders.length ? (
                orderHistory.data.orders.slice(0, 6).map((order) => (
                  <button
                    key={order.id}
                    className={cn(
                      "grid gap-1 rounded-lg border border-border/70 bg-background/35 p-2 text-left transition hover:bg-muted/40 focus:outline-none focus:ring-2 focus:ring-ring",
                      activeOrderId === order.id && "border-primary/40 bg-primary/10",
                    )}
                    type="button"
                    onClick={() => setSelectedOrderId(order.id)}
                  >
                    <span className="flex items-center justify-between gap-2 text-xs">
                      <span className={order.side === "BUY" ? "text-emerald-400" : "text-rose-400"}>
                        {order.side} {order.type}
                      </span>
                      <span className="text-muted-foreground">{order.status}</span>
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {order.executedQty} {order.symbol.replace(/USDT$/i, "")} at {order.price || "market"}
                    </span>
                  </button>
                ))
              ) : (
                <PanelState text="No persisted sandbox orders for this symbol yet." />
              )}
            </div>
          ) : null}

          {activeOrderId ? (
            <div className="rounded-lg border border-border/70 bg-background/35 p-3">
              <h5 className="mb-2 flex items-center gap-2 text-xs font-semibold">
                <CheckCircle2 className="h-4 w-4 text-primary" aria-hidden="true" />
                Fills and status events
              </h5>
              {selectedOrder.isLoading ? <PanelState text="Loading order detail..." /> : null}
              {selectedOrder.isError ? (
                <PanelState tone="error" text="Order detail unavailable from backend." />
              ) : null}
              {selectedOrder.data ? (
                <div className="grid gap-3 text-xs">
                  <div>
                    <div className="mb-1 font-medium">Fills</div>
                    {selectedOrder.data.fills.length ? (
                      <div className="grid gap-1 text-muted-foreground">
                        {selectedOrder.data.fills.map((fill, index) => (
                          <span key={`${fill.exchangeTradeId ?? index}-${fill.price}`}>
                            {fill.quantity} at {fill.price}, fee {fill.commission} {fill.commissionAsset ?? ""}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <span className="text-muted-foreground">No fills recorded.</span>
                    )}
                  </div>
                  <div>
                    <div className="mb-1 font-medium">Events</div>
                    {selectedOrder.data.events.length ? (
                      <div className="grid gap-1 text-muted-foreground">
                        {selectedOrder.data.events.map((event) => (
                          <span key={event.id ?? `${event.eventType}-${event.createdAt}`}>
                            {event.eventType} {event.status ? `(${event.status})` : ""}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <span className="text-muted-foreground">No status events recorded.</span>
                    )}
                  </div>
                </div>
              ) : null}
            </div>
          ) : null}
        </section>
      </div>
    </div>
  )
}

function RiskAlertModal({
  alert,
  pending,
  onConfirm,
  onCancel,
}: {
  alert: RiskAlert
  pending: boolean
  onConfirm: () => void
  onCancel: () => void
}) {
  const flagLabel = alert.flag ? RISK_FLAG_LABEL[alert.flag] ?? alert.flag : "Behavioral"
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="risk-alert-title"
      data-testid="risk-alert-modal"
    >
      <div className="w-full max-w-sm rounded-xl border border-amber-500/40 bg-card p-5 shadow-xl">
        <div className="mb-3 flex items-center gap-2">
          <AlertTriangle className="h-5 w-5 text-amber-400" aria-hidden="true" />
          <h3 id="risk-alert-title" className="text-sm font-semibold">
            High-risk order detected
          </h3>
        </div>
        <p className="mb-2 text-sm text-muted-foreground">
          RiskGuard flagged this order as{" "}
          <span data-testid="risk-alert-flag" className="font-semibold text-amber-300">
            {flagLabel}
          </span>
          .
        </p>
        {alert.reasons.length ? (
          <ul className="mb-4 list-disc pl-5 text-xs text-muted-foreground">
            {alert.reasons.map((reason) => (
              <li key={reason}>{reason}</li>
            ))}
          </ul>
        ) : null}
        <p className="mb-4 text-xs text-muted-foreground">
          Placing trades in this state often leads to losses. Do you want to place it anyway?
        </p>
        <div className="flex justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            data-testid="risk-alert-cancel-btn"
            onClick={onCancel}
            disabled={pending}
          >
            Cancel
          </Button>
          <Button
            type="button"
            data-testid="risk-alert-confirm-btn"
            className="bg-amber-500 text-white hover:bg-amber-600"
            onClick={onConfirm}
            disabled={pending}
          >
            {pending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" /> : null}
            Place anyway
          </Button>
        </div>
      </div>
    </div>
  )
}

function BalanceBox({
  label,
  loading,
  value,
}: {
  label: string
  loading?: boolean
  value: string
}) {
  return (
    <span className="rounded-lg border border-border/70 bg-background/40 px-3 py-2">
      <span className="block text-[11px] uppercase text-muted-foreground">{label}</span>
      <span className="mt-1 block text-sm font-semibold tabular-nums">
        {loading ? "Loading..." : value}
      </span>
    </span>
  )
}

function PanelState({
  text,
  tone = "muted",
}: {
  text: string
  tone?: "error" | "muted"
}) {
  return (
    <div
      className={cn(
        "rounded-lg border px-3 py-3 text-sm",
        tone === "error"
          ? "border-destructive/30 bg-destructive/10 text-destructive"
          : "border-border bg-muted/30 text-muted-foreground",
      )}
    >
      {text}
    </div>
  )
}
