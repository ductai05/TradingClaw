import { useState } from "react"
import { useSearchParams } from "react-router-dom"
import { Bell } from "lucide-react"

import { EmptyState } from "@/components/shared/empty-state"
import { ErrorState } from "@/components/shared/error-state"
import { PageHeader } from "@/components/shared/page-header"
import { PageSkeleton } from "@/components/shared/skeletons"
import { notifySuccess, notifyWarning } from "@/components/shared/toast-events"
import { Button } from "@/components/ui/button"
import {
  defaultNotificationPreferences,
} from "./settings-schemas"
import type { CredentialDisplay, ExchangeStatus, SettingsScreenState } from "./types"
import { ConnectedExchangesStatus } from "./components/connected-exchanges-status"
import { CredentialManagement } from "./components/credential-management"
import { NotificationPreferences } from "./components/notification-preferences"
import { ThemePreferences } from "./components/theme-preferences"

const credentials: CredentialDisplay[] = [
  {
    id: "binance-key",
    label: "Binance API key",
    maskedValue: "bin_****_7K2A",
    updatedAt: "2026-06-02T00:00:00.000Z",
  },
]

const exchanges: ExchangeStatus[] = [
  { id: "binance", name: "Binance", status: "connected" },
  { id: "coinbase", name: "Coinbase", status: "disconnected" },
]

function stateFromSearch(value: string | null): SettingsScreenState {
  if (
    value === "loading" ||
    value === "empty" ||
    value === "unauthorized" ||
    value === "validation" ||
    value === "network"
  ) {
    return value
  }
  return "ready"
}

export default function SettingsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const screenState = stateFromSearch(searchParams.get("state"))
  const [preferences, setPreferences] = useState(defaultNotificationPreferences)

  if (screenState === "loading") return <PageSkeleton />
  if (screenState === "empty") {
    return <EmptyState icon={Bell} title="No settings available" description="Account settings will appear after profile initialization." />
  }
  if (screenState === "unauthorized") {
    return <ErrorState error={new Error("Unauthorized")} title="Settings require authentication" />
  }
  if (screenState === "network") {
    return (
      <ErrorState
        error={new Error("Network request failed.")}
        title="Settings unavailable"
        onRetry={() => setSearchParams({})}
      />
    )
  }

  function saveSettings() {
    if (screenState === "validation") {
      notifyWarning("Validation error", "Review settings before saving.")
      return
    }
    notifySuccess("Settings saved", "Preferences updated.")
  }

  return (
    <div className="space-y-4">
      <PageHeader title="Settings" subtitle="Account, credential, notification, and exchange controls" />
      {screenState === "validation" ? (
        <p className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-sm text-amber-700 dark:text-amber-300">
          Review settings before saving.
        </p>
      ) : null}
      <div className="grid gap-4 xl:grid-cols-2">
        <CredentialManagement credentials={credentials} />
        <NotificationPreferences
          preferences={preferences}
          onChange={setPreferences}
        />
        <ThemePreferences />
        <ConnectedExchangesStatus exchanges={exchanges} />
      </div>
      <Button type="button" onClick={saveSettings}>
        Save settings
      </Button>
    </div>
  )
}
