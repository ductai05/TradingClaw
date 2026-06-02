import { Progress } from "@/components/ui/progress"
import { getPasswordStrength } from "@/features/auth/schemas"
import { cn } from "@/lib/utils"

interface PasswordStrengthMeterProps {
  password: string
}

export function PasswordStrengthMeter({ password }: PasswordStrengthMeterProps) {
  const strength = getPasswordStrength(password)
  const tone =
    strength.valid
      ? "text-emerald-300"
      : strength.score >= 3
        ? "text-amber-300"
        : "text-rose-300"

  return (
    <div className="grid gap-2 rounded-lg border border-white/10 bg-white/[0.04] p-2" aria-live="polite">
      <Progress
        value={strength.percent}
        className="h-1.5 bg-white/10 [&>div]:bg-emerald-300"
        aria-label="Password strength"
      />
      <div className="flex items-center justify-between text-xs">
        <span className="text-slate-400">Password strength</span>
        <span className={cn("font-medium", tone)}>{strength.label}</span>
      </div>
    </div>
  )
}
