import { useId, useState } from "react"
import { KeyRound, ShieldCheck, UserCircle } from "lucide-react"

import { GlassSurface } from "@/components/shared/glass-surface"
import { ProtectedWorkflowState } from "@/components/shared/protected-workflow-state"
import { FormSkeleton } from "@/components/shared/skeletons"
import { notifyError, notifySuccess, notifyWarning } from "@/components/shared/toast-events"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { changePasswordSchema, type ChangePasswordFormValues } from "@/features/auth/schemas"
import type { ProfileFormValues } from "@/features/settings/types"
import { mapProfileErrorStatus } from "@/features/profile/profile-api"
import { ProfileForm } from "@/features/profile/profile-form"
import { useProfile, useUpdateProfile } from "@/features/profile/use-profile"
import { useAuth } from "@/hooks/use-auth"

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
  const { changePassword } = useAuth()
  const currentPasswordId = useId()
  const newPasswordId = useId()
  const confirmPasswordId = useId()
  const [passwordValues, setPasswordValues] = useState<ChangePasswordFormValues>({
    currentPassword: "",
    password: "",
    confirmPassword: "",
  })
  const [passwordErrors, setPasswordErrors] = useState<Partial<Record<keyof ChangePasswordFormValues | "root", string>>>({})
  const [passwordStatus, setPasswordStatus] = useState<"idle" | "saving" | "success">("idle")

  async function saveProfile(values: ProfileFormValues) {
    await updateProfileMutation.mutateAsync(values)
  }

  function updatePasswordValue<K extends keyof ChangePasswordFormValues>(
    key: K,
    value: ChangePasswordFormValues[K],
  ) {
    setPasswordValues((current) => ({ ...current, [key]: value }))
    setPasswordStatus("idle")
  }

  async function savePassword() {
    const result = changePasswordSchema.safeParse(passwordValues)
    if (!result.success) {
      setPasswordStatus("idle")
      setPasswordErrors(
        Object.fromEntries(
          result.error.issues.map((issue) => [String(issue.path[0]), issue.message]),
        ),
      )
      notifyWarning("Password validation failed", "Review password fields before saving.")
      return
    }

    setPasswordErrors({})
    setPasswordStatus("saving")
    const response = await changePassword(result.data)

    if (response.error) {
      setPasswordStatus("idle")
      setPasswordErrors({ root: response.error.message })
      notifyError("Password update failed", response.error.message)
      return
    }

    setPasswordValues({ currentPassword: "", password: "", confirmPassword: "" })
    setPasswordStatus("success")
    notifySuccess("Password updated", "Use the new password next time you sign in.")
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

      <GlassSurface className="grid gap-5 rounded-lg p-4 sm:p-5">
        <div className="flex min-w-0 items-start gap-3">
          <div className="active-pulse flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-primary/30 bg-primary/15 text-primary">
            <KeyRound className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h2 className="text-lg font-semibold tracking-tight">Change password</h2>
            <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
              Verify the current password before Supabase updates the account password.
            </p>
          </div>
        </div>

        {passwordErrors.root ? (
          <p className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
            {passwordErrors.root}
          </p>
        ) : null}
        {passwordStatus === "success" ? (
          <p className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-300">
            Password updated.
          </p>
        ) : null}

        <div className="grid gap-4 md:grid-cols-3">
          <div className="grid gap-2 text-sm">
            <label className="font-medium" htmlFor={currentPasswordId}>Current password</label>
            <Input
              id={currentPasswordId}
              aria-invalid={Boolean(passwordErrors.currentPassword)}
              aria-describedby={passwordErrors.currentPassword ? `${currentPasswordId}-error` : undefined}
              autoComplete="current-password"
              className="bg-background/70"
              type="password"
              value={passwordValues.currentPassword}
              onChange={(event) => updatePasswordValue("currentPassword", event.target.value)}
            />
            {passwordErrors.currentPassword ? (
              <span id={`${currentPasswordId}-error`} className="text-xs text-destructive">
                {passwordErrors.currentPassword}
              </span>
            ) : null}
          </div>
          <div className="grid gap-2 text-sm">
            <label className="font-medium" htmlFor={newPasswordId}>New password</label>
            <Input
              id={newPasswordId}
              aria-invalid={Boolean(passwordErrors.password)}
              aria-describedby={passwordErrors.password ? `${newPasswordId}-error` : undefined}
              autoComplete="new-password"
              className="bg-background/70"
              type="password"
              value={passwordValues.password}
              onChange={(event) => updatePasswordValue("password", event.target.value)}
            />
            {passwordErrors.password ? (
              <span id={`${newPasswordId}-error`} className="text-xs text-destructive">
                {passwordErrors.password}
              </span>
            ) : null}
          </div>
          <div className="grid gap-2 text-sm">
            <label className="font-medium" htmlFor={confirmPasswordId}>Confirm new password</label>
            <Input
              id={confirmPasswordId}
              aria-invalid={Boolean(passwordErrors.confirmPassword)}
              aria-describedby={passwordErrors.confirmPassword ? `${confirmPasswordId}-error` : undefined}
              autoComplete="new-password"
              className="bg-background/70"
              type="password"
              value={passwordValues.confirmPassword}
              onChange={(event) => updatePasswordValue("confirmPassword", event.target.value)}
            />
            {passwordErrors.confirmPassword ? (
              <span id={`${confirmPasswordId}-error`} className="text-xs text-destructive">
                {passwordErrors.confirmPassword}
              </span>
            ) : null}
          </div>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-muted-foreground">
            Password values are sent only to Supabase Auth and are not stored in browser preferences.
          </p>
          <Button
            type="button"
            className="interactive-lift w-fit"
            disabled={passwordStatus === "saving"}
            onClick={savePassword}
          >
            {passwordStatus === "saving" ? "Changing..." : "Change password"}
          </Button>
        </div>
      </GlassSurface>
    </div>
  )
}
