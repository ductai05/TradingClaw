/* eslint-disable react-refresh/only-export-components */
import { createContext, useEffect, useMemo, useState, type PropsWithChildren } from "react"

export type ThemePreference = "light" | "dark" | "system"

interface ThemeContextValue {
  theme: ThemePreference
  setTheme: (theme: ThemePreference) => void
}

export const THEME_STORAGE_KEY = "tradingclaw-theme"

export const ThemeContext = createContext<ThemeContextValue | null>(null)

function readStoredTheme(): ThemePreference {
  if (typeof window === "undefined") return "system"
  const value = window.localStorage.getItem(THEME_STORAGE_KEY)
  return value === "light" || value === "dark" || value === "system" ? value : "system"
}

function systemPrefersDark() {
  return window.matchMedia?.("(prefers-color-scheme: dark)").matches ?? false
}

function applyTheme(theme: ThemePreference) {
  if (typeof window === "undefined") return
  const dark = theme === "dark" || (theme === "system" && systemPrefersDark())
  document.documentElement.classList.toggle("dark", dark)
}

export function ThemeProvider({ children }: PropsWithChildren) {
  const [theme, setThemeState] = useState<ThemePreference>(() => readStoredTheme())

  useEffect(() => {
    applyTheme(theme)
    window.localStorage.setItem(THEME_STORAGE_KEY, theme)
  }, [theme])

  useEffect(() => {
    if (theme !== "system") return
    const media = window.matchMedia?.("(prefers-color-scheme: dark)")
    if (!media) return
    const handler = () => applyTheme("system")
    media.addEventListener("change", handler)
    return () => media.removeEventListener("change", handler)
  }, [theme])

  const value = useMemo(
    () => ({
      theme,
      setTheme: setThemeState,
    }),
    [theme],
  )

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}
