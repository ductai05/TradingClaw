import { useState } from "react"
import { ShieldCheck, UserCircle } from "lucide-react"

import { GlassSurface } from "@/components/shared/glass-surface"
import { notifyWarning } from "@/components/shared/toast-events"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { profileFormSchema, defaultProfileValues } from "@/features/settings/settings-schemas"
import type { ProfileFormValues } from "@/features/settings/types"
import { cn } from "@/lib/utils"
import type { Profile } from "./profile-api"

interface ProfileFormProps {
  className?: string
  description?: string
  errorMessage?: string
  onSubmit: (values: ProfileFormValues) => Promise<unknown> | unknown
  profile: Profile
  saving?: boolean
  title?: string
}

function valuesFromProfile(profile: Profile): ProfileFormValues {
  return {
    fullName: profile.fullName || defaultProfileValues.fullName,
    avatarUrl: profile.avatarUrl || "",
    riskLevel: profile.riskLevel || "medium",
  }
}

export function ProfileForm({
  className,
  description = "Update identity details that appear across protected TradingClaw workflows.",
  errorMessage,
  onSubmit,
  profile,
  saving = false,
  title = "Account profile",
}: ProfileFormProps) {
  const [values, setValues] = useState<ProfileFormValues>(() => valuesFromProfile(profile))
  const [errors, setErrors] = useState<Record<string, string>>({})

  function updateValue<K extends keyof ProfileFormValues>(key: K, value: ProfileFormValues[K]) {
    setValues((current) => ({ ...current, [key]: value }))
  }

  async function handleSubmit() {
    const result = profileFormSchema.safeParse(values)
    if (!result.success) {
      setErrors(
        Object.fromEntries(
          result.error.issues.map((issue) => [String(issue.path[0]), issue.message]),
        ),
      )
      notifyWarning("Validation error", "Review profile fields before saving.")
      return
    }

    setErrors({})
    await onSubmit(result.data)
  }

  return (
    <GlassSurface
      className={cn(
        "grid gap-5 rounded-lg p-4 shadow-[0_24px_90px_hsl(var(--primary)/0.12)] sm:p-5",
        className,
      )}
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 items-start gap-3">
          <div className="active-pulse flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-primary/30 bg-primary/15 text-primary">
            <UserCircle className="h-6 w-6" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h2 className="text-lg font-semibold tracking-tight">{title}</h2>
            <p className="mt-1 max-w-2xl text-sm text-muted-foreground">{description}</p>
          </div>
        </div>
        <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-xs font-medium text-emerald-300">
          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
          Backend linked
        </span>
      </div>

      {errorMessage ? (
        <p className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {errorMessage}
        </p>
      ) : null}

      <div className="grid gap-4 md:grid-cols-2">
        <label className="grid gap-2 text-sm">
          <span className="font-medium">Full name</span>
          <Input
            aria-invalid={Boolean(errors.fullName)}
            className="bg-background/70"
            value={values.fullName}
            onChange={(event) => updateValue("fullName", event.target.value)}
          />
          {errors.fullName ? <span className="text-xs text-destructive">{errors.fullName}</span> : null}
        </label>
        <label className="grid gap-2 text-sm">
          <span className="font-medium">Avatar URL</span>
          <Input
            aria-invalid={Boolean(errors.avatarUrl)}
            className="bg-background/70"
            placeholder="https://..."
            value={values.avatarUrl}
            onChange={(event) => updateValue("avatarUrl", event.target.value)}
          />
          {errors.avatarUrl ? <span className="text-xs text-destructive">{errors.avatarUrl}</span> : null}
        </label>
        <label className="grid gap-2 text-sm md:col-span-2">
          <span className="font-medium">Risk level</span>
          <select
            className="h-9 rounded-lg border border-glass-border bg-background/70 px-3 text-sm outline-none transition-colors focus-visible:focus-premium"
            value={values.riskLevel}
            onChange={(event) => updateValue("riskLevel", event.target.value as ProfileFormValues["riskLevel"])}
          >
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
          </select>
        </label>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-muted-foreground">
          Changes are saved through the backend profile API and refresh the shared profile cache.
        </p>
        <Button type="button" className="interactive-lift" disabled={saving} onClick={handleSubmit}>
          {saving ? "Saving..." : "Save profile"}
        </Button>
      </div>
    </GlassSurface>
  )
}
