import { AUTH_STORAGE_MODE_KEY, SUPABASE_STORAGE_KEY } from "@/lib/supabase"

export function testSupabaseSession(expiresAt = 4102444800) {
  return {
    access_token: "test-access-token",
    refresh_token: "test-refresh-token",
    token_type: "bearer",
    expires_in: 3600,
    expires_at: expiresAt,
    user: {
      id: "test-user",
      aud: "authenticated",
      role: "authenticated",
      email: "trader@example.com",
      app_metadata: {},
      user_metadata: { full_name: "Test Trader" },
      created_at: "2026-06-02T00:00:00.000Z",
      updated_at: "2026-06-02T00:00:00.000Z",
    },
  }
}

export function seedStoredAuthSession(mode: "local" | "session" = "local") {
  window.localStorage.setItem(AUTH_STORAGE_MODE_KEY, mode)
  const target = mode === "local" ? window.localStorage : window.sessionStorage
  target.setItem(SUPABASE_STORAGE_KEY, JSON.stringify(testSupabaseSession()))
}

export function clearStoredAuthSession() {
  window.localStorage.removeItem(AUTH_STORAGE_MODE_KEY)
  window.localStorage.removeItem(SUPABASE_STORAGE_KEY)
  window.sessionStorage.removeItem(SUPABASE_STORAGE_KEY)
}
