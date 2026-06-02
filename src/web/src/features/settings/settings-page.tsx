import { useState } from "react"
import { useSearchParams } from "react-router-dom"
import { Bell, KeyRound, Palette, PlugZap, UserCog } from "lucide-react"

import { EmptyState } from "@/components/shared/empty-state"
import { ErrorState } from "@/components/shared/error-state"
import { GlassSurface } from "@/components/shared/glass-surface"
import { PageHeader } from "@/components/shared/page-header"
import { PageSkeleton } from "@/components/shared/skeletons"
import { notifySuccess, notifyWarning } from "@/components/shared/toast-events"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { defaultNotificationPreferences } from "./settings-schemas"
import type { CredentialDisplay, ExchangeStatus, SettingsScreenState } from "./types"
import { ConnectedExchangesStatus } from "./components/connected-exchanges-status"
import { CredentialManagement } from "./components/credential-management"
import { NotificationPreferences } from "./components/notification-preferences"
import { ProfileSettingsTab } from "./components/profile-settings-tab"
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

type SettingsTab = "profile" | "credentials" | "notifications" | "appearance" | "exchanges"

const tabs: Array<{ id: SettingsTab; label: string; icon: typeof UserCog }> = [
  { id: "profile", label: "Profile", icon: UserCog },
  { id: "credentials", label: "Credentials", icon: KeyRound },
  { id: "notifications", label: "Notifications", icon: Bell },
  { id: "appearance", label: "Appearance", icon: Palette },
  { id: "exchanges", label: "Exchanges", icon: PlugZap },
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
  const [activeTab, setActiveTab] = useState<SettingsTab>("profile")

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
    <div className="space-y-5">
      <PageHeader title="Settings" subtitle="Account, credential, notification, and exchange controls" />
      {screenState === "validation" ? (
        <p className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-sm text-amber-700 dark:text-amber-300">
          Review settings before saving.
        </p>
      ) : null}

      <GlassSurface className="grid gap-4 p-3 md:grid-cols-[220px_minmax(0,1fr)] md:p-4">
        <nav className="grid gap-1 md:auto-rows-min" aria-label="Settings sections">
          {tabs.map(({ id, icon: Icon, label }) => (
            <button
              key={id}
              type="button"
              className={cn(
                "flex items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-muted-foreground transition-colors hover:bg-white/5 hover:text-foreground",
                activeTab === id && "border border-primary/30 bg-primary/10 text-primary shadow-[0_0_24px_hsl(var(--primary)/0.12)]",
              )}
              onClick={() => setActiveTab(id)}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              {label}
            </button>
          ))}
        </nav>

        <div className="min-w-0">
          {activeTab === "profile" ? <ProfileSettingsTab /> : null}
          {activeTab === "credentials" ? <CredentialManagement credentials={credentials} /> : null}
          {activeTab === "notifications" ? (
            <div className="grid gap-4">
              <NotificationPreferences preferences={preferences} onChange={setPreferences} />
              <Button type="button" className="w-fit interactive-lift" onClick={saveSettings}>
                Save settings
              </Button>
            </div>
          ) : null}
          {activeTab === "appearance" ? <ThemePreferences /> : null}
          {activeTab === "exchanges" ? <ConnectedExchangesStatus exchanges={exchanges} /> : null}
        </div>
      </GlassSurface>
    </div>
  )
}
