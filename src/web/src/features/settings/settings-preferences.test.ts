import { describe, expect, it } from "vitest"

import { defaultNotificationPreferences, togglePreference } from "./settings-schemas"

describe("settings preference helpers", () => {
  it("toggles a notification preference without mutating the original", () => {
    const next = togglePreference(defaultNotificationPreferences, "pushAlerts")

    expect(next.pushAlerts).toBe(true)
    expect(defaultNotificationPreferences.pushAlerts).toBe(false)
  })
})
