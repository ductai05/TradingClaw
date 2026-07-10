import { useState, useRef } from "react"
import { ShieldCheck, UserCircle, Shield, Layers, Zap, Camera, Pencil, Check, X } from "lucide-react"

import { GlassSurface } from "@/components/shared/glass-surface"
import { notifyWarning } from "@/components/shared/toast-events"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { profileFormSchema, defaultProfileValues } from "@/features/settings/settings-schemas"
import type { ProfileFormValues } from "@/features/settings/types"
import { useAuth } from "@/hooks/use-auth"
import { cn } from "@/lib/utils"
import type { Profile } from "./profile-api"

interface ProfileFormProps {
  className?: string
  errorMessage?: string
  onSubmit: (values: ProfileFormValues) => Promise<unknown> | unknown
  profile: Profile
  saving?: boolean
}

function valuesFromProfile(profile: Profile): ProfileFormValues {
  return {
    fullName: profile.fullName || defaultProfileValues.fullName,
    avatarUrl: profile.avatarUrl || "",
    riskLevel: profile.riskLevel || "medium",
  }
}

const riskOptions = [
  {
    value: "low" as const,
    label: "Low Risk",
    description: "Low volatility, focused on capital preservation and steady returns.",
    icon: Shield,
    highlightClass: "border-emerald-500 bg-emerald-500/10 text-emerald-400 shadow-sm shadow-emerald-500/20",
  },
  {
    value: "medium" as const,
    label: "Medium Risk",
    description: "Balanced growth and risk, suitable for moderate market fluctuations.",
    icon: Layers,
    highlightClass: "border-amber-500 bg-amber-500/10 text-amber-400 shadow-sm shadow-amber-500/20",
  },
  {
    value: "high" as const,
    label: "High Risk",
    description: "High volatility, maximizing aggressive returns through active trading.",
    icon: Zap,
    highlightClass: "border-rose-500 bg-rose-500/10 text-rose-400 shadow-sm shadow-rose-500/20",
  },
]

export function ProfileForm({
  className,
  errorMessage,
  onSubmit,
  profile,
  saving = false,
}: ProfileFormProps) {
  const { user } = useAuth()
  const [values, setValues] = useState<ProfileFormValues>(() => valuesFromProfile(profile))
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [isEditingName, setIsEditingName] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  function updateValue<K extends keyof ProfileFormValues>(key: K, value: ProfileFormValues[K]) {
    setValues((current) => ({ ...current, [key]: value }))
  }

  function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    if (!file) return

    if (file.size > 2 * 1024 * 1024) {
      notifyWarning("File too large", "Please select an image smaller than 2MB.")
      return
    }

    const reader = new FileReader()
    reader.onload = (e) => {
      const dataUrl = e.target?.result
      if (typeof dataUrl === "string") {
        updateValue("avatarUrl", dataUrl)
      }
    }
    reader.readAsDataURL(file)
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
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center gap-4 flex-1">
          {/* Circular Interactive Avatar Uploader */}
          <div className="group relative flex h-16 w-16 shrink-0 items-center justify-center rounded-full border border-glass-border bg-card overflow-hidden">
            {values.avatarUrl ? (
              <img src={values.avatarUrl} alt="Avatar" className="h-full w-full object-cover" />
            ) : (
              <UserCircle className="h-10 w-10 text-muted-foreground/60" aria-hidden="true" />
            )}

            {/* Hover overlay */}
            <div
              onClick={() => fileInputRef.current?.click()}
              className="absolute inset-0 bg-black/60 text-white flex flex-col items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-200 gap-1 text-[9px] font-medium leading-none cursor-pointer select-none"
            >
              <Camera className="size-3.5" />
              <span>Upload avatar</span>
            </div>

            <input
              type="file"
              ref={fileInputRef}
              accept="image/*"
              className="hidden"
              onChange={handleFileChange}
            />
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 flex-wrap min-h-[32px]">
              {isEditingName ? (
                <div className="flex flex-col gap-1">
                  <div className="flex items-center gap-1.5">
                    <Input
                      value={values.fullName}
                      aria-label="Full name"
                      aria-invalid={Boolean(errors.fullName)}
                      onChange={(event) => updateValue("fullName", event.target.value)}
                      className={cn(
                        "h-8 max-w-[220px] text-sm py-1 px-2 bg-background/90",
                        errors.fullName && "border-destructive focus-visible:ring-destructive"
                      )}
                      autoFocus
                      onKeyDown={(e) => {
                        if (e.key === "Enter") setIsEditingName(false)
                        if (e.key === "Escape") {
                          updateValue("fullName", profile.fullName || "")
                          setIsEditingName(false)
                        }
                      }}
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      className="h-8 w-8 text-emerald-400 hover:text-emerald-300 hover:bg-emerald-500/10"
                      onClick={() => setIsEditingName(false)}
                    >
                      <Check className="size-4" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      className="h-8 w-8 text-rose-400 hover:text-rose-300 hover:bg-rose-500/10"
                      onClick={() => {
                        updateValue("fullName", profile.fullName || "")
                        setIsEditingName(false)
                      }}
                    >
                      <X className="size-4" />
                    </Button>
                  </div>
                  {errors.fullName && <span className="text-[10px] text-destructive leading-none">{errors.fullName}</span>}
                </div>
              ) : (
                <div className="flex items-center gap-1.5">
                  <h2 className="text-xl font-bold tracking-tight text-foreground">{values.fullName}</h2>
                  <button
                    type="button"
                    onClick={() => setIsEditingName(true)}
                    className="text-muted-foreground hover:text-foreground transition-colors p-1 rounded hover:bg-muted/50 focus:outline-none"
                    aria-label="Edit name"
                  >
                    <Pencil className="size-3.5" />
                  </button>
                </div>
              )}
            </div>
            <p className="text-xs text-muted-foreground mt-0.5 font-medium">{user?.email || profile.email || "Email unavailable"}</p>
          </div>
        </div>

        <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-xs font-medium text-emerald-300 shrink-0">
          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
          Verified
        </span>
      </div>

      {errorMessage ? (
        <p className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {errorMessage}
        </p>
      ) : null}

      <div className="grid gap-4 md:grid-cols-2">
        <div className="grid gap-2 text-sm md:col-span-2">
          <span className="font-medium">Risk level</span>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {riskOptions.map((opt) => {
              const Icon = opt.icon
              const isSelected = values.riskLevel === opt.value
              return (
                <div
                  key={opt.value}
                  onClick={() => updateValue("riskLevel", opt.value)}
                  className={cn(
                    "flex flex-col gap-2 rounded-xl border p-4 cursor-pointer transition-all duration-200 select-none hover:bg-muted/30",
                    isSelected
                      ? opt.highlightClass
                      : "border-glass-border bg-background/30 text-muted-foreground hover:border-muted-foreground/20 hover:text-foreground"
                  )}
                >
                  <div className="flex items-center gap-2">
                    <Icon className={cn("size-4 shrink-0", isSelected ? "" : "text-muted-foreground")} />
                    <span className="font-semibold text-sm">{opt.label}</span>
                  </div>
                  <p className="text-xs leading-normal opacity-90">{opt.description}</p>
                </div>
              )
            })}
          </div>
        </div>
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
