import { Sparkles } from "lucide-react"

import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

interface WelcomeStepProps {
  error?: string
  fullName: string
  onFullNameChange: (value: string) => void
}

export function WelcomeStep({ error, fullName, onFullNameChange }: WelcomeStepProps) {
  return (
    <div className="grid gap-5">
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary">
          <Sparkles className="h-5 w-5" aria-hidden="true" />
        </div>
        <div className="grid gap-1">
          <h1 className="text-2xl font-semibold tracking-normal text-foreground">Set up your trading profile</h1>
          <p className="max-w-xl text-sm text-muted-foreground">
            Add the essentials before entering the workspace.
          </p>
        </div>
      </div>
      <div className="grid gap-2">
        <Label htmlFor="onboarding-full-name">Full name</Label>
        <Input
          id="onboarding-full-name"
          autoComplete="name"
          value={fullName}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? "onboarding-full-name-error" : undefined}
          onChange={(event) => onFullNameChange(event.target.value)}
        />
        {error ? (
          <p id="onboarding-full-name-error" className="text-sm text-destructive">
            {error}
          </p>
        ) : null}
      </div>
    </div>
  )
}
