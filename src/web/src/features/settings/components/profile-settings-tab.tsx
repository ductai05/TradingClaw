import { ShieldCheck, UserCircle } from "lucide-react"

import { GlassSurface } from "@/components/shared/glass-surface"
import { ProtectedWorkflowState } from "@/components/shared/protected-workflow-state"
import { FormSkeleton } from "@/components/shared/skeletons"
import type { ProfileFormValues } from "@/features/settings/types"
import { mapProfileErrorStatus } from "@/features/profile/profile-api"
import { ProfileForm } from "@/features/profile/profile-form"
import { useProfile, useUpdateProfile } from "@/features/profile/use-profile"

function copyForStatus(status: ReturnType<typeof mapProfileErrorStatus>) {
  if (status === "unauthorized") {
    return {
      title: "Profile requires authentication",
      description: "Sign in again before changing profile settings.",
    }
  }
  if (status === "validation-error") {
    return {
      title: "Profile validation failed",
      description: "The backend rejected these account values.",
    }
  }
  if (status === "network-error") {
    return {
      title: "Profile settings unavailable",
      description: "The backend profile request could not be completed.",
    }
  }
  return {
    title: "Profile settings unavailable",
    description: "Profile settings could not be loaded.",
  }
}

export function ProfileSettingsTab() {
  const profileQuery = useProfile()
  const updateProfileMutation = useUpdateProfile()

  async function saveProfile(values: ProfileFormValues) {
    await updateProfileMutation.mutateAsync(values)
  }

  if (profileQuery.isPending) return <FormSkeleton />

  if (profileQuery.isError) {
    const status = mapProfileErrorStatus(profileQuery.error)
    const copy = copyForStatus(status)
    return (
      <ProtectedWorkflowState
        status={status === "ready" ? "error" : status}
        title={copy.title}
        description={copy.description}
        onRetry={status === "network-error" ? () => void profileQuery.refetch() : undefined}
      />
    )
  }

  if (!profileQuery.data) {
    return (
      <ProtectedWorkflowState
        status="error"
        title="Profile settings unavailable"
        description="Profile data is required before changing profile settings."
      />
    )
  }

  return (
    <div className="grid gap-4">
      <div className="grid gap-3 md:grid-cols-2">
        <GlassSurface className="rounded-lg p-4" variant="subtle">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-primary/25 bg-primary/10 text-primary">
              <UserCircle className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h2 className="text-sm font-semibold">Identity</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Profile name, avatar, and account display values stay connected to the shared profile workflow.
              </p>
            </div>
          </div>
        </GlassSurface>
        <GlassSurface className="rounded-lg p-4" variant="subtle">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-emerald-500/25 bg-emerald-500/10 text-emerald-300">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h2 className="text-sm font-semibold">Risk posture</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Risk level remains an account preference and does not change trading execution behavior.
              </p>
            </div>
          </div>
        </GlassSurface>
      </div>

      <ProfileForm
        key={profileQuery.data.updatedAt ?? profileQuery.data.fullName}
        title="Profile details"
        description="Edit the name, avatar, and risk posture shared by profile and settings screens."
        profile={profileQuery.data}
        saving={updateProfileMutation.isPending}
        errorMessage={updateProfileMutation.isError ? updateProfileMutation.error.message : undefined}
        onSubmit={saveProfile}
      />
    </div>
  )
}
