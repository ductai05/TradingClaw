import { create } from "zustand"

import type { AuthError, AuthEventName, AuthSession, AuthStorageMode, AuthUser } from "@/features/auth/types"
import { clearAuthStorage, getAuthStorageMode, migrateAuthStorage } from "@/lib/supabase"

interface AuthState {
  user: AuthUser | null
  session: AuthSession | null
  accessToken: string | null
  rememberMe: boolean
  storageMode: AuthStorageMode
  loading: boolean
  initialized: boolean
  isReady: boolean
  error: AuthError | null
  lastAuthEvent: AuthEventName | null
  setSession: (session: AuthSession | null, accessToken: string | null) => void
  setLoading: (loading: boolean) => void
  setInitialized: (initialized: boolean) => void
  setReady: (isReady: boolean) => void
  setError: (error: AuthError | null) => void
  setLastAuthEvent: (event: AuthEventName | null) => void
  migrateRememberMe: (rememberMe: boolean) => void
  clearAuthState: () => void
  logoutCleanup: () => void
}

function modeForRememberMe(rememberMe: boolean): AuthStorageMode {
  return rememberMe ? "local" : "session"
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  session: null,
  accessToken: null,
  rememberMe: getAuthStorageMode() === "local",
  storageMode: getAuthStorageMode(),
  loading: true,
  initialized: false,
  isReady: false,
  error: null,
  lastAuthEvent: null,
  setSession: (session, accessToken) =>
    set({
      user: session?.user ?? null,
      session,
      accessToken,
      rememberMe: session?.rememberMe ?? get().rememberMe,
      storageMode: session?.storageMode ?? get().storageMode,
      error: null,
      initialized: true,
      loading: false,
      isReady: true,
    }),
  setLoading: (loading) => set({ loading }),
  setInitialized: (initialized) => set({ initialized, isReady: initialized }),
  setReady: (isReady) => set({ isReady }),
  setError: (error) => set({ error, initialized: true, loading: false, isReady: true }),
  setLastAuthEvent: (event) => set({ lastAuthEvent: event }),
  migrateRememberMe: (rememberMe) => {
    const storageMode = modeForRememberMe(rememberMe)
    migrateAuthStorage(storageMode)
    set((state) => ({
      rememberMe,
      storageMode,
      session: state.session ? { ...state.session, rememberMe, storageMode } : null,
    }))
  },
  clearAuthState: () =>
    set({
      user: null,
      session: null,
      accessToken: null,
      error: null,
      lastAuthEvent: "signed_out",
      initialized: true,
      loading: false,
      isReady: true,
    }),
  logoutCleanup: () => {
    clearAuthStorage()
    set({
      user: null,
      session: null,
      accessToken: null,
      rememberMe: false,
      storageMode: "session",
      error: null,
      lastAuthEvent: "signed_out",
      initialized: true,
      loading: false,
      isReady: true,
    })
  },
}))

export function selectAccessToken() {
  return useAuthStore.getState().accessToken
}

export function selectAuthIsReady() {
  return useAuthStore.getState().isReady
}
