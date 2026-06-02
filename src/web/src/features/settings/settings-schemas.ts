import { z } from "zod"

import type { NotificationPreferences, ProfileFormValues } from "./types"

export const profileFormSchema = z.object({
  fullName: z.string().trim().min(2, "Full name is required."),
  avatarUrl: z.string().trim().url("Avatar must be a valid URL.").or(z.literal("")),
  riskLevel: z.enum(["low", "medium", "high"]),
})

export const defaultProfileValues: ProfileFormValues = {
  fullName: "TradingClaw User",
  avatarUrl: "",
  riskLevel: "medium",
}

export const defaultNotificationPreferences: NotificationPreferences = {
  emailAlerts: true,
  pushAlerts: false,
  tradeConfirmations: true,
}

export function togglePreference(
  preferences: NotificationPreferences,
  key: keyof NotificationPreferences,
) {
  return {
    ...preferences,
    [key]: !preferences[key],
  }
}
