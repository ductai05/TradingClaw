import { BellRing, CheckCircle2 } from "lucide-react"

import { GlassSurface } from "@/components/shared/glass-surface"
import { Switch } from "@/components/ui/switch"
import type { NotificationPreferences as NotificationPreferencesValue } from "../types"

interface NotificationPreferencesProps {
  preferences: NotificationPreferencesValue
  onChange: (preferences: NotificationPreferencesValue) => void
}

const labels: Record<keyof NotificationPreferencesValue, string> = {
  emailAlerts: "Email alerts",
  pushAlerts: "Push alerts",
  tradeConfirmations: "Trade confirmations",
}

const descriptions: Record<keyof NotificationPreferencesValue, string> = {
  emailAlerts: "Send account and market alerts to the email address on the profile.",
  pushAlerts: "Show browser push alerts for urgent trading events.",
  tradeConfirmations: "Confirm simulated trade actions and state changes.",
}

const groups: Array<{
  description: string
  icon: typeof BellRing
  keys: Array<keyof NotificationPreferencesValue>
  title: string
}> = [
    {
      description: "Choose where time-sensitive alerts should appear.",
      icon: BellRing,
      keys: ["emailAlerts", "pushAlerts"],
      title: "Delivery channels",
    },
    {
      description: "Keep action feedback visible before/after execution steps.",
      icon: CheckCircle2,
      keys: ["tradeConfirmations"],
      title: "Trade workflow",
    },
  ]

export function NotificationPreferences({
  onChange,
  preferences,
}: NotificationPreferencesProps) {
  return (
    <section className="grid gap-4" aria-labelledby="notification-preferences-heading">
      <GlassSurface className="rounded-lg p-4" variant="subtle">
        <h2 id="notification-preferences-heading" className="text-sm font-semibold">
          Notifications
        </h2>
        <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
          Notification preferences are saved locally and grouped by delivery channel and trading workflow.
        </p>
      </GlassSurface>

      <div className="grid gap-3 md:grid-cols-2">
        {groups.map(({ description, icon: Icon, keys, title }) => (
          <GlassSurface key={title} className="rounded-lg p-4" variant="subtle">
            <div className="mb-4 flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-primary/25 bg-primary/10 text-primary">
                <Icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <h3 className="text-sm font-semibold">{title}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{description}</p>
              </div>
            </div>
            <div className="grid gap-3">
              {keys.map((key) => (
                <label
                  key={key}
                  className="flex min-h-14 items-center justify-between gap-4 rounded-lg border border-border/70 bg-background/45 px-3 py-2 text-sm"
                >
                  <span>
                    <span className="block font-medium">{labels[key]}</span>
                    <span className="mt-0.5 block text-xs text-muted-foreground">
                      {descriptions[key]}
                    </span>
                  </span>
                  <Switch
                    checked={preferences[key]}
                    onCheckedChange={(checked) => onChange({ ...preferences, [key]: checked })}
                  />
                </label>
              ))}
            </div>
          </GlassSurface>
        ))}
      </div>
    </section>
  )
}
