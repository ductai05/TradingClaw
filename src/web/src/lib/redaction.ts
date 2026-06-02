const TOKEN_PATTERNS = [
  /Bearer\s+[A-Za-z0-9._-]+/gi,
  /eyJ[A-Za-z0-9._-]+\.[A-Za-z0-9._-]+\.[A-Za-z0-9._-]+/g,
]

const SECRET_KEY_PATTERN = /(api[_-]?secret|secret|token|access[_-]?token|refresh[_-]?token|private[_-]?key)$/i

export function redactSensitiveText(value: string) {
  return TOKEN_PATTERNS.reduce(
    (current, pattern) => current.replace(pattern, "[redacted]"),
    value,
  )
}

export function maskCredentialValue(value: string, visibleStart = 3, visibleEnd = 4) {
  if (!value) return ""
  if (value.length <= visibleStart + visibleEnd) return "*".repeat(value.length)
  return `${value.slice(0, visibleStart)}_****_${value.slice(-visibleEnd)}`
}

export function redactSecretFields<T>(value: T): T {
  if (Array.isArray(value)) return value.map((item) => redactSecretFields(item)) as T
  if (!value || typeof value !== "object") return value

  return Object.fromEntries(
    Object.entries(value).map(([key, entry]) => [
      key,
      SECRET_KEY_PATTERN.test(key)
        ? "[redacted]"
        : typeof entry === "string"
          ? redactSensitiveText(entry)
          : redactSecretFields(entry),
    ]),
  ) as T
}
