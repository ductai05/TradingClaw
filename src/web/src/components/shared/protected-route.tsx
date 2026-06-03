import { Navigate, Outlet, useLocation } from "react-router-dom"

import { LoadingSpinner } from "@/components/shared/loading-spinner"
import { useAuth } from "@/hooks/use-auth"

export function ProtectedRoute() {
  const location = useLocation()
  const { isAuthenticated, isReady, loading } = useAuth()

  if (loading || !isReady) {
    return <LoadingSpinner fullPage />
  }

  if (!isAuthenticated) {
    return (
      <Navigate
        to="/login"
        replace
        state={{
          from: location,
          authMessage: "Sign in to access this workspace.",
        }}
      />
    )
  }

  return <Outlet />
}
