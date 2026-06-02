import { LineChart, ShieldCheck } from "lucide-react"

import { cn } from "@/lib/utils"

interface AuthLogoProps {
  compact?: boolean
  className?: string
}

export function AuthLogo({ compact, className }: AuthLogoProps) {
  return (
    <div className={cn("flex items-center gap-3", className)}>
      <div className="relative flex size-10 items-center justify-center rounded-lg border border-white/15 bg-white/10 text-white shadow-lg shadow-black/20">
        <LineChart className="size-5 auth-logo-pulse" aria-hidden="true" />
        <ShieldCheck
          className="absolute -right-1 -bottom-1 size-4 rounded-full bg-emerald-400 p-0.5 text-slate-950"
          aria-hidden="true"
        />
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
