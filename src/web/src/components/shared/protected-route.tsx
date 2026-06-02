import { useState } from "react"
import { Navigate, Outlet, useLocation } from "react-router-dom"

import { LoadingSpinner } from "@/components/shared/loading-spinner"
import { useAuth } from "@/hooks/use-auth"

export function ProtectedRoute() {
  const location = useLocation()
  const { initialized, isAuthenticated, loading, session } = useAuth()
  const [initialTimestamp] = useState(() => Date.now())
  const sessionExpired = session?.expiresAt ? session.expiresAt * 1000 <= initialTimestamp : false

  if (loading || !initialized) {
    return <LoadingSpinner fullPage />
  }

  if (!isAuthenticated || sessionExpired) {
    return (
      <Navigate
        to="/login"
        replace
        state={{
          from: location,
          authMessage: sessionExpired
            ? "Your session expired. Sign in to continue."
            : "Sign in to access this workspace.",
        }}
      />
    )
  }

  return <Outlet />
}
