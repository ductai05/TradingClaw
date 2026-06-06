import { z } from "zod"

import type {
  NotificationPreferences as NotificationPreferenceValues,
  ProfileFormValues,
} from "./types"

export const profileFormSchema = z.object({
  fullName: z.string().trim().min(2, "Full name is required."),
  avatarUrl: z
    .string()
    .trim()
    .refine(
      (val) => val === "" || val.startsWith("data:image/") || z.string().url().safeParse(val).success,
      "Avatar must be a valid URL or image upload.",
    ),
  riskLevel: z.enum(["low", "medium", "high"]),
})

export const defaultProfileValues: ProfileFormValues = {
  fullName: "TradingClaw User",
  avatarUrl: "",
  riskLevel: "medium",
}

export const NOTIFICATION_PREFERENCES_STORAGE_KEY = "tradingclaw-notification-preferences"

export const defaultNotificationPreferences: NotificationPreferenceValues = {
  emailAlerts: true,
  pushAlerts: false,
  tradeConfirmations: true,
}

function safeStorage() {
  return typeof window === "undefined" ? undefined : window.localStorage
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value)
}

export function loadNotificationPreferences(
  storage: Storage | undefined = safeStorage(),
): NotificationPreferenceValues {
  if (!storage) return defaultNotificationPreferences

  try {
    const raw = storage.getItem(NOTIFICATION_PREFERENCES_STORAGE_KEY)
    if (!raw) return defaultNotificationPreferences
    const parsed = JSON.parse(raw) as unknown
    if (!isRecord(parsed)) return defaultNotificationPreferences

    return {
      emailAlerts:
        typeof parsed.emailAlerts === "boolean"
          ? parsed.emailAlerts
          : defaultNotificationPreferences.emailAlerts,
      pushAlerts:
        typeof parsed.pushAlerts === "boolean"
          ? parsed.pushAlerts
          : defaultNotificationPreferences.pushAlerts,
      tradeConfirmations:
        typeof parsed.tradeConfirmations === "boolean"
          ? parsed.tradeConfirmations
          : defaultNotificationPreferences.tradeConfirmations,
    }
  } catch {
    return defaultNotificationPreferences
  }
}

export function saveNotificationPreferences(
  preferences: NotificationPreferenceValues,
  storage: Storage | undefined = safeStorage(),
) {
  storage?.setItem(NOTIFICATION_PREFERENCES_STORAGE_KEY, JSON.stringify(preferences))
}

export function togglePreference(
  preferences: NotificationPreferenceValues,
  key: keyof NotificationPreferenceValues,
) {
  return {
    ...preferences,
    [key]: !preferences[key],
  }
}
