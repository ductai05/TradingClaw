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

export function NotificationPreferences({
  onChange,
  preferences,
}: NotificationPreferencesProps) {
  return (
    <section className="grid gap-3 rounded-lg border border-border bg-card p-4">
      <h2 className="text-sm font-medium">Notifications</h2>
      {Object.entries(preferences).map(([key, value]) => {
        const typedKey = key as keyof NotificationPreferencesValue
        return (
          <label key={key} className="flex items-center justify-between gap-3 text-sm">
            {labels[typedKey]}
            <Switch
              checked={value}
              onCheckedChange={(checked) => onChange({ ...preferences, [typedKey]: checked })}
            />
          </label>
        )
      })}
    </section>
  )
}
