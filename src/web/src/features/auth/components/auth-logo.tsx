import { cn } from "@/lib/utils"

interface AuthLogoProps {
  compact?: boolean
  className?: string
}

export function AuthLogo({ compact, className }: AuthLogoProps) {
  return (
    <div className={cn("flex items-center gap-3", className)}>
      <div className="relative flex size-10 items-center justify-center rounded-lg border border-white/15 bg-white/10 text-white shadow-lg shadow-black/20">
        <img src="/logo.svg" alt="TradingClaw Logo" className="size-6 auth-logo-pulse" />
      </div>
      {!compact ? (
        <div>
          <div className="text-base font-semibold tracking-normal text-white">TradingClaw</div>
          <div className="text-xs text-slate-300">Secure trading workspace</div>
        </div>
      ) : null}
    </div>
  )
}
