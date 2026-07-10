import { useCallback } from "react"

import { normalizeAuthError } from "@/features/auth/auth-errors"
import type {
  AuthError,
  AuthUser,
  ChangePasswordInput,
  ForgotPasswordInput,
  LoginInput,
  RegisterInput,
  ResetPasswordInput,
} from "@/features/auth/types"
import { mapSupabaseSession, mapSupabaseUser } from "@/features/auth/types"
import { getAuthStorageMode, supabase } from "@/lib/supabase"
import { useAuthStore } from "@/stores/auth-store"

interface AuthActionResult<T = void> {
  data?: T
  error: AuthError | null
}

function authRedirectUrl(path: string) {
  if (typeof window === "undefined") return undefined
  return `${window.location.origin}${path}`
}

export function useAuth() {
  const state = useAuthStore()

  const login = useCallback(async (input: LoginInput): Promise<AuthActionResult> => {
    const store = useAuthStore.getState()
    store.setLoading(true)
    store.setError(null)
    store.migrateRememberMe(input.rememberMe)

    const { data, error } = await supabase.auth.signInWithPassword({
      email: input.email,
      password: input.password,
    })

    if (error || !data.session) {
      const normalized = normalizeAuthError(error, "Unable to sign in with these credentials.")
      store.setError(normalized)
      return { error: normalized }
    }

    const storageMode = getAuthStorageMode()
    store.setSession(
      mapSupabaseSession(data.session, input.rememberMe, storageMode),
      data.session.access_token,
    )
    store.setLastAuthEvent("signed_in")
    return { error: null }
  }, [])

  const register = useCallback(async (input: RegisterInput): Promise<AuthActionResult> => {
    const store = useAuthStore.getState()
    store.setLoading(true)
    store.setError(null)

    const { data, error } = await supabase.auth.signUp({
      email: input.email,
      password: input.password,
      options: {
        data: { full_name: input.fullName },
        emailRedirectTo: authRedirectUrl("/login"),
      },
    })

    if (error) {
      const normalized = normalizeAuthError(error, "Unable to create this account.")
      store.setError(normalized)
      return { error: normalized }
    }

    if (data.session) {
      const storageMode = getAuthStorageMode()
      store.setSession(
        mapSupabaseSession(data.session, storageMode === "local", storageMode),
        data.session.access_token,
      )
    } else {
      store.setLoading(false)
      store.setInitialized(true)
    }

    store.setLastAuthEvent("signed_in")
    return { error: null }
  }, [])

  const logout = useCallback(async (): Promise<AuthActionResult> => {
    const store = useAuthStore.getState()
    store.setLoading(true)
    store.setError(null)

    let signOutError: unknown = null
    try {
      const { error } = await supabase.auth.signOut()
      signOutError = error
    } catch (error) {
      signOutError = error
    } finally {
      store.logoutCleanup()
    }

    if (signOutError) {
      const normalized = normalizeAuthError(signOutError, "Signed out locally, but remote sign out failed.")
      store.setError(normalized)
      return { error: normalized }
    }

    return { error: null }
  }, [])

  const forgotPassword = useCallback(
    async (input: ForgotPasswordInput): Promise<AuthActionResult> => {
      const store = useAuthStore.getState()
      store.setLoading(true)
      store.setError(null)

      const { error } = await supabase.auth.resetPasswordForEmail(input.email, {
        redirectTo: authRedirectUrl("/reset-password"),
      })

      if (error) {
        const normalized = normalizeAuthError(error, "Unable to send password reset instructions.")
        store.setError(normalized)
        return { error: normalized }
      }

      store.setLoading(false)
      return { error: null }
    },
    [],
  )

  const resetPassword = useCallback(
    async (input: ResetPasswordInput): Promise<AuthActionResult> => {
      const store = useAuthStore.getState()
      store.setLoading(true)
      store.setError(null)

      const { error } = await supabase.auth.updateUser({ password: input.password })

      if (error) {
        const normalized = normalizeAuthError(error, "Unable to update password.")
        store.setError(normalized)
        return { error: normalized }
      }

      store.setLoading(false)
      store.setLastAuthEvent("user_updated")
      return { error: null }
    },
    [],
  )

  const changePassword = useCallback(
    async (input: ChangePasswordInput): Promise<AuthActionResult> => {
      const store = useAuthStore.getState()
      store.setLoading(true)
      store.setError(null)

      if (input.password !== input.confirmPassword) {
        const validationError: AuthError = {
          code: "password_mismatch",
          message: "Passwords do not match.",
          source: "validation",
          recoverable: true,
          field: "confirmPassword",
        }
        store.setError(validationError)
        return { error: validationError }
      }

      const { data: userData, error: userError } = await supabase.auth.getUser()
      const email = userData.user?.email

      if (userError || !email) {
        const normalized = userError
          ? normalizeAuthError(userError, "Sign in again before changing your password.")
          : {
              code: "current_user_missing",
              message: "Sign in again before changing your password.",
              source: "supabase",
              recoverable: false,
            } satisfies AuthError
        store.setError(normalized)
        return { error: normalized }
      }

      const reauthResult = await supabase.auth.signInWithPassword({
        email,
        password: input.currentPassword,
      })

      if (reauthResult.error) {
        const normalized = normalizeAuthError(
          reauthResult.error,
          "Current password could not be verified.",
        )
        store.setError(normalized)
        return { error: normalized }
      }

      if (reauthResult.data.session) {
        const storageMode = getAuthStorageMode()
        store.setSession(
          mapSupabaseSession(reauthResult.data.session, storageMode === "local", storageMode),
          reauthResult.data.session.access_token,
        )
      }

      const { error } = await supabase.auth.updateUser({ password: input.password })

      if (error) {
        const normalized = normalizeAuthError(error, "Unable to update password.")
        store.setError(normalized)
        return { error: normalized }
      }

      store.setLoading(false)
      store.setLastAuthEvent("user_updated")
      return { error: null }
    },
    [],
  )

  const getCurrentUser = useCallback(async (): Promise<AuthActionResult<AuthUser | null>> => {
    const { data, error } = await supabase.auth.getUser()

    if (error) {
      const normalized = normalizeAuthError(error, "Unable to load the current user.")
      useAuthStore.getState().setError(normalized)
      return { error: normalized }
    }

    return { data: data.user ? mapSupabaseUser(data.user) : null, error: null }
  }, [])

  return {
    ...state,
    isAuthenticated: Boolean(state.session && state.user),
    login,
    register,
    logout,
    forgotPassword,
    resetPassword,
    changePassword,
    getCurrentUser,
  }
}
