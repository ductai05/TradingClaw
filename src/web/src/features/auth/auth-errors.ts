import type { AuthError } from "./types"

const TOKEN_PATTERNS = [
  /Bearer\s+[A-Za-z0-9._-]+/gi,
  /eyJ[A-Za-z0-9._-]+\.[A-Za-z0-9._-]+\.[A-Za-z0-9._-]+/g,
]

function redactTokenValues(message: string) {
  return TOKEN_PATTERNS.reduce(
    (current, pattern) => current.replace(pattern, "[redacted]"),
    message,
  )
}

export function normalizeAuthError(error: unknown, fallback = "Authentication failed."): AuthError {
  if (error && typeof error === "object") {
    const candidate = error as {
      code?: unknown
      message?: unknown
      status?: unknown
      name?: unknown
    }
    const status = typeof candidate.status === "number" ? candidate.status : undefined
    const code =
      typeof candidate.code === "string"
        ? candidate.code
        : status === 400 || status === 422
          ? "validation_error"
          : status === 401 || status === 403
            ? "unauthorized"
            : typeof candidate.name === "string"
              ? candidate.name
              : "auth_error"
    const message =
      typeof candidate.message === "string"
        ? redactTokenValues(candidate.message)
        : fallback

    return {
      code,
      message,
      source: status === 400 || status === 422 ? "validation" : "supabase",
      recoverable: code !== "unauthorized",
    }
  }

  return {
    code: "unknown_auth_error",
    message: fallback,
    source: "unknown",
    recoverable: true,
  }
}

export function redactedAuthMessage(message: string) {
  return redactTokenValues(message)
}
