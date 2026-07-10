import { beforeEach, describe, expect, it, vi } from "vitest"

import {
  AUTH_STORAGE_MODE_KEY,
  SUPABASE_STORAGE_KEY,
  createSupabaseStorage,
  migrateAuthStorage,
  setAuthStorageMode,
} from "./supabase"

describe("Supabase auth storage adapter", () => {
  beforeEach(() => {
    window.localStorage.clear()
    window.sessionStorage.clear()
    setAuthStorageMode("session")
  })

  it("writes and reads from the active auth storage mode", () => {
    const storage = createSupabaseStorage()

    storage.setItem(SUPABASE_STORAGE_KEY, "session-value")

    expect(storage.getItem(SUPABASE_STORAGE_KEY)).toBe("session-value")
    expect(window.sessionStorage.getItem(SUPABASE_STORAGE_KEY)).toBe("session-value")
    expect(window.localStorage.getItem(SUPABASE_STORAGE_KEY)).toBeNull()

    setAuthStorageMode("local")
    storage.setItem(SUPABASE_STORAGE_KEY, "local-value")

    expect(storage.getItem(SUPABASE_STORAGE_KEY)).toBe("local-value")
    expect(window.localStorage.getItem(SUPABASE_STORAGE_KEY)).toBe("local-value")
  })

  it("migrates persisted auth sessions when remember-me storage changes", () => {
    window.sessionStorage.setItem(SUPABASE_STORAGE_KEY, "stored-session")

    migrateAuthStorage("local")

    expect(window.localStorage.getItem(SUPABASE_STORAGE_KEY)).toBe("stored-session")
    expect(window.sessionStorage.getItem(SUPABASE_STORAGE_KEY)).toBeNull()
    expect(window.localStorage.getItem(AUTH_STORAGE_MODE_KEY)).toBe("local")

    migrateAuthStorage("session")

    expect(window.sessionStorage.getItem(SUPABASE_STORAGE_KEY)).toBe("stored-session")
    expect(window.localStorage.getItem(SUPABASE_STORAGE_KEY)).toBeNull()
    expect(window.localStorage.getItem(AUTH_STORAGE_MODE_KEY)).toBe("session")
  })

  it("restores the selected storage mode when the module initializes after a reload", async () => {
    window.localStorage.setItem(AUTH_STORAGE_MODE_KEY, "local")

    vi.resetModules()
    const supabaseModule = await import("./supabase")
    const storage = supabaseModule.createSupabaseStorage()

    expect(supabaseModule.getAuthStorageMode()).toBe("local")

    storage.setItem(SUPABASE_STORAGE_KEY, "reload-session")

    expect(window.localStorage.getItem(SUPABASE_STORAGE_KEY)).toBe("reload-session")
    expect(window.sessionStorage.getItem(SUPABASE_STORAGE_KEY)).toBeNull()
  })
})
