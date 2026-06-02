import { UserCog } from "lucide-react"

import { EmptyState } from "@/components/shared/empty-state"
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
      <EmptyState
        icon={UserCog}
        title="No profile found"
        description="Profile settings will appear after account setup."
      />
    )
  }

  return (
    <ProfileForm
      key={profileQuery.data.updatedAt ?? profileQuery.data.fullName}
      title="Profile details"
      description="Edit the name, avatar, and risk posture shared by profile and settings screens."
      profile={profileQuery.data}
      saving={updateProfileMutation.isPending}
      errorMessage={updateProfileMutation.isError ? updateProfileMutation.error.message : undefined}
      onSubmit={saveProfile}
    />
  )
}
