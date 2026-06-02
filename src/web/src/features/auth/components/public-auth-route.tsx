import { Navigate, Outlet, useLocation } from "react-router-dom"

import { LoadingSpinner } from "@/components/shared/loading-spinner"
import { useAuth } from "@/hooks/use-auth"

type AuthRedirectState = {
  from?: { pathname?: string }
}

export function PublicAuthRoute() {
  const location = useLocation()
  const { initialized, isAuthenticated, loading } = useAuth()
  const redirectPath = (location.state as AuthRedirectState | null)?.from?.pathname ?? "/"

  if (loading || !initialized) {
    return <LoadingSpinner fullPage />
  }

  if (isAuthenticated) {
    return <Navigate to={redirectPath} replace />
  }

  return <Outlet />
}
