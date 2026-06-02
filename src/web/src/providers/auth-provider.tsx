import { useEffect, type PropsWithChildren } from "react"
import type { AuthChangeEvent, Session as SupabaseSession } from "@supabase/supabase-js"

import { normalizeAuthError } from "@/features/auth/auth-errors"
import type { AuthEventName } from "@/features/auth/types"
import { mapSupabaseSession } from "@/features/auth/types"
import { setApiAuthTokenProvider, setApiUnauthorizedHandler } from "@/lib/api-client"
import { getAuthStorageMode, supabase } from "@/lib/supabase"
import { selectAccessToken, useAuthStore } from "@/stores/auth-store"

export const INITIAL_SESSION_RESTORE_TIMEOUT_MS = 3000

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
    return
  }

  const storageMode = getAuthStorageMode()
  state.setSession(
    mapSupabaseSession(session, storageMode === "local", storageMode),
    session.access_token,
  )
  state.setLastAuthEvent(event)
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
    let mounted = true

    setApiAuthTokenProvider(selectAccessToken)
    setApiUnauthorizedHandler(async () => {
      await supabase.auth.signOut()
      useAuthStore.getState().logoutCleanup()
    })

    async function loadInitialSession() {
      useAuthStore.getState().setLoading(true)
      const state = useAuthStore.getState()
      const result = await getInitialSessionWithTimeout().catch((error: unknown) => ({
        data: { session: null },
        error,
      }))
      if (!mounted) return

      if (result.error) {
        state.logoutCleanup()
        state.setError(normalizeAuthError(result.error, "Unable to restore session."))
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
        return
      }
      syncSession(session, AUTH_EVENT_MAP[event] ?? null)
    })

    void loadInitialSession()

    return () => {
      mounted = false
      subscription.unsubscribe()
      setApiAuthTokenProvider(null)
      setApiUnauthorizedHandler(null)
    }
  }, [])

  return children
}
