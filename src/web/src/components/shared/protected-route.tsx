import { Navigate, Outlet, useLocation } from "react-router-dom"

import { LoadingSpinner } from "@/components/shared/loading-spinner"
import { ProtectedWorkflowState } from "@/components/shared/protected-workflow-state"
import { isProfileMissingError } from "@/features/profile/profile-api"
import { useProfile } from "@/features/profile/use-profile"
import { useAuth } from "@/hooks/use-auth"

export function ProtectedRoute() {
  const location = useLocation()
  const { isAuthenticated, isReady, loading } = useAuth()
  const isOnboardingRoute = location.pathname === "/onboarding"
  const shouldCheckProfile = isReady && isAuthenticated
  const profileQuery = useProfile({ enabled: shouldCheckProfile })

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

  if (profileQuery.isPending || profileQuery.isLoading) {
    return <LoadingSpinner fullPage />
  }

  if (profileQuery.isError) {
    if (isProfileMissingError(profileQuery.error)) {
      if (isOnboardingRoute) return <Outlet />
      return <Navigate to="/onboarding" replace state={{ from: location }} />
    }

    return (
      <div className="min-h-screen bg-background p-6">
        <ProtectedWorkflowState
          status="network-error"
          title="Profile unavailable"
          description="The profile service could not be reached. Retry before continuing."
          onRetry={() => void profileQuery.refetch()}
        />
      </div>
    )
  }

  if (isOnboardingRoute && profileQuery.data) {
    return <Navigate to="/" replace />
  }

  return <Outlet />
}
