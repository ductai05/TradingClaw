import { describe, expect, it } from "vitest"

import {
  defaultNotificationPreferences,
  loadNotificationPreferences,
  NOTIFICATION_PREFERENCES_STORAGE_KEY,
  saveNotificationPreferences,
  togglePreference,
} from "./settings-schemas"

function createFakeStorage(initial?: Iterable<readonly [string, string]>): Storage {
  const storage = new Map<string, string>(initial)

  return {
    get length() {
      return storage.size
    },
    clear: () => storage.clear(),
    getItem: (key: string) => storage.get(key) ?? null,
    key: (index: number) => Array.from(storage.keys())[index] ?? null,
    removeItem: (key: string) => storage.delete(key),
    setItem: (key: string, value: string) => {
      storage.set(key, value)
    },
  }
}

describe("settings preference helpers", () => {
  it("toggles a notification preference without mutating the original", () => {
    const next = togglePreference(defaultNotificationPreferences, "pushAlerts")

    expect(next.pushAlerts).toBe(true)
    expect(defaultNotificationPreferences.pushAlerts).toBe(false)
  })

  it("loads defaults when notification preferences are missing or malformed", () => {
    const fakeStorage = createFakeStorage()

    expect(loadNotificationPreferences(fakeStorage)).toEqual(defaultNotificationPreferences)

    fakeStorage.setItem(NOTIFICATION_PREFERENCES_STORAGE_KEY, "not-json")

    expect(loadNotificationPreferences(fakeStorage)).toEqual(defaultNotificationPreferences)
  })

  it("merges partial stored boolean preferences with defaults", () => {
    const fakeStorage = createFakeStorage([
      [
        NOTIFICATION_PREFERENCES_STORAGE_KEY,
        JSON.stringify({ pushAlerts: true, emailAlerts: false, ignored: true }),
      ],
    ])

    expect(loadNotificationPreferences(fakeStorage)).toEqual({
      emailAlerts: false,
      pushAlerts: true,
      tradeConfirmations: true,
    })
  })

  it("saves notification preferences under the required localStorage key", () => {
    const fakeStorage = createFakeStorage()

    saveNotificationPreferences(
      { emailAlerts: false, pushAlerts: true, tradeConfirmations: false },
      fakeStorage,
    )

    expect(fakeStorage.getItem(NOTIFICATION_PREFERENCES_STORAGE_KEY)).toBe(
      JSON.stringify({ emailAlerts: false, pushAlerts: true, tradeConfirmations: false }),
    )
  })
})
