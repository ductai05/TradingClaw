import { useState } from "react"
import { useSearchParams } from "react-router-dom"
import { User } from "lucide-react"

import { EmptyState } from "@/components/shared/empty-state"
import { ErrorState } from "@/components/shared/error-state"
import { PageHeader } from "@/components/shared/page-header"
import { FormSkeleton } from "@/components/shared/skeletons"
import { notifySuccess, notifyWarning } from "@/components/shared/toast-events"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { profileFormSchema, defaultProfileValues } from "@/features/settings/settings-schemas"
import type { ProfileFormValues, SettingsScreenState } from "@/features/settings/types"

function stateFromSearch(value: string | null): SettingsScreenState {
  if (
    value === "loading" ||
    value === "empty" ||
    value === "unauthorized" ||
    value === "validation" ||
    value === "network"
  ) {
    return value
  }
  return "ready"
}

export default function ProfilePage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const screenState = stateFromSearch(searchParams.get("state"))
  const [values, setValues] = useState<ProfileFormValues>(defaultProfileValues)
  const [errors, setErrors] = useState<Record<string, string>>({})

  if (screenState === "loading") return <FormSkeleton />
  if (screenState === "empty") {
    return <EmptyState icon={User} title="No profile found" description="Profile data will appear after account setup." />
  }
  if (screenState === "unauthorized") {
    return <ErrorState error={new Error("Unauthorized")} title="Profile requires authentication" />
  }
  if (screenState === "network") {
    return (
      <ErrorState
        error={new Error("Network request failed.")}
        title="Profile unavailable"
        onRetry={() => setSearchParams({})}
      />
    )
  }

  function updateValue<K extends keyof ProfileFormValues>(key: K, value: ProfileFormValues[K]) {
    setValues((current) => ({ ...current, [key]: value }))
  }

  function saveProfile() {
    const result = profileFormSchema.safeParse(values)
    if (!result.success || screenState === "validation") {
      setErrors(
        Object.fromEntries(
          (result.success ? [{ path: ["fullName"], message: "Profile validation failed." }] : result.error.issues).map(
            (issue) => [String(issue.path[0]), issue.message],
          ),
        ),
      )
      notifyWarning("Validation error", "Review profile fields before saving.")
      return
    }
    setErrors({})
    notifySuccess("Profile saved", "Profile changes updated.")
  }

  return (
    <div className="space-y-4">
      <PageHeader title="Profile" subtitle="Identity, avatar, and risk preference" />
      <div className="grid max-w-xl gap-4 rounded-lg border border-border bg-card p-4">
        <label className="grid gap-2 text-sm">
          Full name
          <Input
            value={values.fullName}
            onChange={(event) => updateValue("fullName", event.target.value)}
          />
          {errors.fullName ? <span className="text-xs text-destructive">{errors.fullName}</span> : null}
        </label>
        <label className="grid gap-2 text-sm">
          Avatar URL
          <Input
            value={values.avatarUrl}
            onChange={(event) => updateValue("avatarUrl", event.target.value)}
          />
          {errors.avatarUrl ? <span className="text-xs text-destructive">{errors.avatarUrl}</span> : null}
        </label>
        <label className="grid gap-2 text-sm">
          Risk level
          <select
            className="h-9 rounded-lg border border-input bg-background px-3 text-sm"
            value={values.riskLevel}
            onChange={(event) => updateValue("riskLevel", event.target.value as ProfileFormValues["riskLevel"])}
          >
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
          </select>
        </label>
        <Button type="button" onClick={saveProfile}>
          Save profile
        </Button>
      </div>
    </div>
  )
}
