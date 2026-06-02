import { createClient, type SupportedStorage } from "@supabase/supabase-js"

import type { AuthStorageMode } from "@/features/auth/types"

export const AUTH_STORAGE_MODE_KEY = "tradingclaw-auth-storage-mode"
export const SUPABASE_STORAGE_KEY = "tradingclaw-auth-session"

let activeStorageMode: AuthStorageMode =
  readStorageMode() ?? "session"

function getBrowserStorage(mode: AuthStorageMode): Storage | null {
  if (typeof window === "undefined") return null
  return mode === "local" ? window.localStorage : window.sessionStorage
}

function readStorageMode(): AuthStorageMode | null {
  if (typeof window === "undefined") return null
  const value = window.localStorage.getItem(AUTH_STORAGE_MODE_KEY)
  return value === "local" || value === "session" ? value : null
}

export function getAuthStorageMode() {
  return activeStorageMode
}

export function setAuthStorageMode(mode: AuthStorageMode) {
  activeStorageMode = mode
  if (typeof window !== "undefined") {
    window.localStorage.setItem(AUTH_STORAGE_MODE_KEY, mode)
  }
}

export function createSupabaseStorage(): SupportedStorage {
  return {
    getItem(key) {
      return getBrowserStorage(activeStorageMode)?.getItem(key) ?? null
    },
    setItem(key, value) {
      getBrowserStorage(activeStorageMode)?.setItem(key, value)
    },
    removeItem(key) {
      if (typeof window === "undefined") return
      window.localStorage.removeItem(key)
      window.sessionStorage.removeItem(key)
    },
  }
}

export function migrateAuthStorage(mode: AuthStorageMode) {
  if (typeof window === "undefined") return

  const from = getBrowserStorage(activeStorageMode)
  const to = getBrowserStorage(mode)
  const value = from?.getItem(SUPABASE_STORAGE_KEY)
  if (value && to) to.setItem(SUPABASE_STORAGE_KEY, value)

  if (mode === "local") {
    window.sessionStorage.removeItem(SUPABASE_STORAGE_KEY)
  } else {
    window.localStorage.removeItem(SUPABASE_STORAGE_KEY)
  }
  setAuthStorageMode(mode)
}

export function clearAuthStorage() {
  if (typeof window === "undefined") return
  window.localStorage.removeItem(AUTH_STORAGE_MODE_KEY)
  window.localStorage.removeItem(SUPABASE_STORAGE_KEY)
  window.sessionStorage.removeItem(SUPABASE_STORAGE_KEY)
}

function getSupabaseEnv() {
  const url = import.meta.env.VITE_SUPABASE_URL?.trim()
  const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim()
  if (!url || !anonKey) {
    throw new Error("VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY are required.")
  }
  return { anonKey, url }
}

const { url, anonKey } = getSupabaseEnv()

export const supabase = createClient(url, anonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
    storageKey: SUPABASE_STORAGE_KEY,
    storage: createSupabaseStorage(),
  },
})
