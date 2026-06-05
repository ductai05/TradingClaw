import { useState } from "react"
import { useSearchParams } from "react-router-dom"
import { Bell, Brain, KeyRound, Palette, UserCog } from "lucide-react"

import { EmptyState } from "@/components/shared/empty-state"
import { ErrorState } from "@/components/shared/error-state"
import { GlassSurface } from "@/components/shared/glass-surface"
import { PageHeader } from "@/components/shared/page-header"
import { PageSkeleton } from "@/components/shared/skeletons"
import { notifySettingsFailed, notifySettingsSaved } from "@/components/shared/toast-events"
import { Button } from "@/components/ui/button"
import { NormalizedApiError } from "@/lib/api-errors"
import { cn } from "@/lib/utils"
import {
  loadNotificationPreferences,
  saveNotificationPreferences,
} from "./settings-schemas"
import type { SettingsScreenState } from "./types"
import { CredentialsSettingsTab } from "./components/credentials-settings-tab"
import { LLMSettingsTab } from "./components/llm-settings-tab"
import { NotificationPreferences as NotificationPreferencesPanel } from "./components/notification-preferences"
import { ProfileSettingsTab } from "./components/profile-settings-tab"
import { ThemePreferences } from "./components/theme-preferences"

type SettingsTab = "profile" | "credentials" | "llm" | "notifications" | "appearance"

const tabs: Array<{ id: SettingsTab; label: string; icon: typeof UserCog }> = [
  { id: "profile", label: "Profile", icon: UserCog },
  { id: "credentials", label: "API Credentials", icon: KeyRound },
  { id: "llm", label: "AI / LLM", icon: Brain },
  { id: "notifications", label: "Notifications", icon: Bell },
  { id: "appearance", label: "Appearance", icon: Palette },
]

function tabFromSearch(value: string | null): SettingsTab {
  return tabs.some((tab) => tab.id === value) ? (value as SettingsTab) : "profile"
}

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
  const [preferences, setPreferences] = useState(loadNotificationPreferences)
  const [activeTab, setActiveTab] = useState<SettingsTab>(() => tabFromSearch(searchParams.get("tab")))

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
      notifySettingsFailed(
        new NormalizedApiError({
          code: "validation_error",
          message: "Review settings before saving.",
          retryable: false,
          status: 422,
        }),
      )
      return
    }
    notifySettingsSaved()
  }

  function updateNotificationPreferences(nextPreferences: typeof preferences) {
    setPreferences(nextPreferences)
    saveNotificationPreferences(nextPreferences)
  }

  function selectTab(nextTab: SettingsTab) {
    setActiveTab(nextTab)
    const nextParams = new URLSearchParams(searchParams)
    nextParams.set("tab", nextTab)
    setSearchParams(nextParams, { replace: true })
  }

  return (
    <div className="space-y-5">
      <PageHeader title="Settings" subtitle="Account, credential, notification, and exchange controls" />
      {screenState === "validation" ? (
        <p className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-sm text-amber-700 dark:text-amber-300">
          Review settings before saving.
        </p>
      ) : null}

      <GlassSurface className="grid gap-4 p-3 sm:p-4 lg:grid-cols-[250px_minmax(0,1fr)]" variant="strong">
        <nav
          className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-1 lg:auto-rows-min"
          aria-label="Settings sections"
        >
          {tabs.map(({ id, icon: Icon, label }) => (
            <button
              key={id}
              type="button"
              aria-current={activeTab === id ? "page" : undefined}
              className={cn(
                "interactive-lift flex min-h-11 items-center gap-2 rounded-lg border border-transparent px-3 py-2 text-left text-sm text-muted-foreground outline-none transition-colors hover:bg-white/5 hover:text-foreground focus-visible:focus-premium",
                activeTab === id && "border border-primary/30 bg-primary/10 text-primary shadow-[0_0_24px_hsl(var(--primary)/0.12)]",
              )}
              onClick={() => selectTab(id)}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              <span className="min-w-0 leading-snug">{label}</span>
            </button>
          ))}
        </nav>

        <section className="min-w-0" aria-live="polite">
          {activeTab === "profile" ? <ProfileSettingsTab /> : null}
          {activeTab === "credentials" ? <CredentialsSettingsTab /> : null}
          {activeTab === "llm" ? <LLMSettingsTab /> : null}
          {activeTab === "notifications" ? (
            <div className="grid gap-4">
              <NotificationPreferencesPanel
                preferences={preferences}
                onChange={updateNotificationPreferences}
              />
              <Button type="button" className="w-fit interactive-lift" onClick={saveSettings}>
                Save settings
              </Button>
            </div>
          ) : null}
          {activeTab === "appearance" ? <ThemePreferences /> : null}
        </section>
      </GlassSurface>
    </div>
  )
}
