import { User } from "lucide-react"

import { EmptyState } from "@/components/shared/empty-state"
import { PageHeader } from "@/components/shared/page-header"
import { ProtectedWorkflowState } from "@/components/shared/protected-workflow-state"
import { FormSkeleton } from "@/components/shared/skeletons"
import type { ProfileFormValues } from "@/features/settings/types"
import { mapProfileErrorStatus } from "./profile-api"
import { ProfileForm } from "./profile-form"
import { useProfile, useUpdateProfile } from "./use-profile"

function errorStateCopy(status: ReturnType<typeof mapProfileErrorStatus>) {
  if (status === "unauthorized") {
    return {
      title: "Profile requires authentication",
      description: "Sign in again before editing account details.",
    }
  }
  if (status === "validation-error") {
    return {
      title: "Profile validation failed",
      description: "The backend rejected the profile values. Review fields and retry.",
    }
  }
  if (status === "network-error") {
    return {
      title: "Profile unavailable",
      description: "The backend profile request could not be completed.",
    }
  }
  return {
    title: "Profile unavailable",
    description: "The profile workflow could not be loaded.",
  }
}

export default function ProfilePage() {
  const profileQuery = useProfile()
  const updateProfileMutation = useUpdateProfile()

  async function saveProfile(values: ProfileFormValues) {
    await updateProfileMutation.mutateAsync(values)
  }

  if (profileQuery.isPending) {
    return (
      <div className="space-y-4">
        <PageHeader title="Profile" subtitle="Identity, avatar, and risk preference" />
        <FormSkeleton />
      </div>
    )
  }

  if (profileQuery.isError) {
    const status = mapProfileErrorStatus(profileQuery.error)
    const copy = errorStateCopy(status)
    return (
      <div className="space-y-4">
        <PageHeader title="Profile" subtitle="Identity, avatar, and risk preference" />
        <ProtectedWorkflowState
          status={status === "ready" ? "error" : status}
          title={copy.title}
          description={copy.description}
          onRetry={status === "network-error" ? () => void profileQuery.refetch() : undefined}
        />
      </div>
    )
  }

  if (!profileQuery.data) {
    return (
      <div className="space-y-4">
        <PageHeader title="Profile" subtitle="Identity, avatar, and risk preference" />
        <EmptyState icon={User} title="No profile found" description="Profile data will appear after account setup." />
      </div>
    )
  }

  return (
    <div className="space-y-5 pb-2">
      <PageHeader title="Profile" subtitle="Identity, avatar, and risk preference" />
      <ProfileForm
        key={profileQuery.data.updatedAt ?? profileQuery.data.fullName}
        profile={profileQuery.data}
        saving={updateProfileMutation.isPending}
        errorMessage={updateProfileMutation.isError ? updateProfileMutation.error.message : undefined}
        onSubmit={saveProfile}
      />
    </div>
  )
}
