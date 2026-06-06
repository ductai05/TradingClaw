import type { Session, User } from "@supabase/supabase-js"

export type AuthStorageMode = "local" | "session"

export type AuthEventName =
  | "initial_session"
  | "signed_in"
  | "signed_out"
  | "token_refreshed"
  | "user_updated"
  | "password_recovery"

export interface AuthUser {
  id: string
  email: string
  fullName?: string
  avatarUrl?: string
  riskLevel?: "low" | "medium" | "high"
}

export interface AuthSession {
  user: AuthUser
  expiresAt?: number
  rememberMe: boolean
  storageMode: AuthStorageMode
}

export interface AuthError {
  code: string
  message: string
  source: "supabase" | "network" | "validation" | "route" | "unknown"
  recoverable: boolean
  field?: string
}

export interface LoginInput {
  email: string
  password: string
  rememberMe: boolean
}

export interface RegisterInput {
  email: string
  password: string
  confirmPassword: string
  fullName: string
  acceptedTerms: boolean
}

export interface ForgotPasswordInput {
  email: string
}

export interface ResetPasswordInput {
  password: string
  confirmPassword: string
}

export interface ChangePasswordInput {
  currentPassword: string
  password: string
  confirmPassword: string
}

export function mapSupabaseUser(user: User): AuthUser {
  return {
    id: user.id,
    email: user.email ?? "",
    fullName:
      typeof user.user_metadata?.full_name === "string"
        ? user.user_metadata.full_name
        : undefined,
    avatarUrl:
      typeof user.user_metadata?.avatar_url === "string"
        ? user.user_metadata.avatar_url
        : undefined,
    riskLevel:
      user.user_metadata?.risk_level === "low" ||
      user.user_metadata?.risk_level === "medium" ||
      user.user_metadata?.risk_level === "high"
        ? user.user_metadata.risk_level
        : undefined,
  }
}

export function mapSupabaseSession(
  session: Session,
  rememberMe: boolean,
  storageMode: AuthStorageMode
): AuthSession {
  return {
    user: mapSupabaseUser(session.user),
    expiresAt: session.expires_at,
    rememberMe,
    storageMode,
  }
}
