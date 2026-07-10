import { useEffect, type PropsWithChildren } from "react"
import type { AuthChangeEvent, Session as SupabaseSession } from "@supabase/supabase-js"

import { normalizeAuthError } from "@/features/auth/auth-errors"
import type { AuthEventName, AuthSession } from "@/features/auth/types"
import { mapSupabaseSession } from "@/features/auth/types"
import {
  notifyApiAuthReady,
  setApiAuthReadyProvider,
  setApiAuthTokenProvider,
  setApiUnauthorizedHandler,
  type ApiUnauthorizedContext,
  type ApiUnauthorizedDecision,
} from "@/lib/api-client"
import { getAuthStorageMode, supabase } from "@/lib/supabase"
import { selectAccessToken, selectAuthIsReady, useAuthStore } from "@/stores/auth-store"

export const INITIAL_SESSION_RESTORE_TIMEOUT_MS = 3000

// Dev-only auth bypass: gated on VITE_ENABLE_MOCKS (true only in .env.mock), so it never
// ships in production builds. Seeds a fake session so protected routes render without a
// real Supabase login — for local UI review with MSW-mocked data.
// MODE !== "test" excludes vitest (which also sets VITE_ENABLE_MOCKS=true via .env.test),
// so the bypass only activates under `vite --mode mock`, never in the test suite or prod.
const MOCK_AUTH_ENABLED =
  import.meta.env.VITE_ENABLE_MOCKS === "true" && import.meta.env.MODE !== "test"

const MOCK_SESSION: AuthSession = {
  user: {
    id: "mock-user-0001",
    email: "trader@tradingclaw.dev",
    fullName: "Mock Trader",
    riskLevel: "medium",
  },
  expiresAt: Math.floor(Date.now() / 1000) + 60 * 60 * 24,
  rememberMe: false,
  storageMode: "session",
}

const AUTH_EVENT_MAP: Partial<Record<AuthChangeEvent, AuthEventName>> = {
  INITIAL_SESSION: "initial_session",
  SIGNED_IN: "signed_in",
  SIGNED_OUT: "signed_out",
  TOKEN_REFRESHED: "token_refreshed",
  USER_UPDATED: "user_updated",
  PASSWORD_RECOVERY: "password_recovery",
}

function syncSession(session: SupabaseSession | null, event: AuthEventName | null) {
  const state = useAuthStore.getState()
  if (!session) {
    state.setSession(null, null)
    state.setLastAuthEvent(event)
    notifyApiAuthReady()
    return
  }

  const storageMode = getAuthStorageMode()
  state.setSession(
    mapSupabaseSession(session, storageMode === "local", storageMode),
    session.access_token,
  )
  state.setLastAuthEvent(event)
  notifyApiAuthReady()
}

function restoreTimeoutError() {
  return new Error("Initial auth session restore timed out.")
}

async function getInitialSessionWithTimeout() {
  let timeoutId: ReturnType<typeof setTimeout> | undefined

  return Promise.race([
    supabase.auth.getSession(),
    new Promise<never>((_, reject) => {
      timeoutId = setTimeout(() => reject(restoreTimeoutError()), INITIAL_SESSION_RESTORE_TIMEOUT_MS)
    }),
  ]).finally(() => {
    if (timeoutId) clearTimeout(timeoutId)
  })
}

export function AuthProvider({ children }: PropsWithChildren) {
  useEffect(() => {
    if (MOCK_AUTH_ENABLED) {
      setApiAuthReadyProvider(selectAuthIsReady)
      setApiAuthTokenProvider(selectAccessToken)
      useAuthStore.getState().setSession(MOCK_SESSION, "mock-access-token")
      notifyApiAuthReady()
      return () => {
        setApiAuthReadyProvider(null)
        setApiAuthTokenProvider(null)
      }
    }

    let mounted = true
    let refreshPromise: Promise<ApiUnauthorizedDecision> | null = null
    let signOutPromise: Promise<void> | null = null

    async function signOutOnce() {
      if (!signOutPromise) {
        signOutPromise = (async () => {
          await supabase.auth.signOut().catch(() => undefined)
          useAuthStore.getState().logoutCleanup()
          notifyApiAuthReady()
        })().finally(() => {
          signOutPromise = null
        })
      }

      return signOutPromise
    }

    async function recoverUnauthorizedRequest(context: ApiUnauthorizedContext): Promise<ApiUnauthorizedDecision> {
      const state = useAuthStore.getState()
      if (!state.isReady) {
        return { retry: false }
      }

      if (context.isRetry) {
        await signOutOnce()
        return { retry: false }
      }

      if (!refreshPromise) {
        refreshPromise = (async () => {
          const result = await supabase.auth.refreshSession().catch((error: unknown) => ({
            data: { session: null },
            error,
          }))

          if (result.error || !result.data.session) {
            await signOutOnce()
            return { retry: false }
          }

          syncSession(result.data.session, "token_refreshed")
          return {
            retry: true,
            token: result.data.session.access_token,
          }
        })().finally(() => {
          refreshPromise = null
        })
      }

      return refreshPromise
    }

    setApiAuthReadyProvider(selectAuthIsReady)
    setApiAuthTokenProvider(selectAccessToken)
    setApiUnauthorizedHandler(recoverUnauthorizedRequest)

    async function loadInitialSession() {
      const state = useAuthStore.getState()
      state.setReady(false)
      state.setLoading(true)
      const result = await getInitialSessionWithTimeout().catch((error: unknown) => ({
        data: { session: null },
        error,
      }))
      if (!mounted) return

      if (result.error) {
        state.logoutCleanup()
        state.setError(normalizeAuthError(result.error, "Unable to restore session."))
        notifyApiAuthReady()
        return
      }

      syncSession(result.data.session, "initial_session")
    }

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_OUT") {
        useAuthStore.getState().logoutCleanup()
        useAuthStore.getState().setLastAuthEvent("signed_out")
        notifyApiAuthReady()
        return
      }
      syncSession(session, AUTH_EVENT_MAP[event] ?? null)
    })

    void loadInitialSession()

    return () => {
      mounted = false
      subscription.unsubscribe()
      setApiAuthReadyProvider(null)
      setApiAuthTokenProvider(null)
      setApiUnauthorizedHandler(null)
    }
  }, [])

  return children
}
