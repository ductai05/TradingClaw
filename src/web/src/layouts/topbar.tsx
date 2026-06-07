import { useState, useEffect } from "react"
import { FileText, Settings, Shield, Upload, Clock, Bot, Sun } from "lucide-react"
import { Link } from "react-router-dom"

import { LogoutControl } from '@/components/shared/logout-control'
import { ThemeToggle } from '@/components/shared/theme-toggle'
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { AVATAR_UPLOAD_CONTRACT, createProfileSummary } from "@/features/profile/profile-api"
import { useProfile } from "@/features/profile/use-profile"
import { useAuth } from "@/hooks/use-auth"
import { useBackendStatus } from "@/hooks/use-backend-status"
import { useDashboardBotStatus } from "@/features/dashboard/hooks/use-dashboard-data"
import type { BackendConnectionStatus } from "@/lib/backend-health"
import { cn } from "@/lib/utils"
import logoImg from "@/assets/logo.svg"

const backendStatusTone: Record<BackendConnectionStatus, string> = {
  checking: "bg-yellow-400 shadow-yellow-400/30",
  connected: "bg-emerald-400 shadow-emerald-400/30",
  disconnected: "bg-red-500 shadow-red-500/30",
  slow: "bg-yellow-400 shadow-yellow-400/30",
}

const backendStatusText: Record<BackendConnectionStatus, string> = {
  checking: "text-yellow-700 dark:text-yellow-300",
  connected: "text-emerald-700 dark:text-emerald-300",
  disconnected: "text-red-700 dark:text-red-300",
  slow: "text-yellow-700 dark:text-yellow-300",
}

export function Topbar() {
  const { isAuthenticated, user } = useAuth()
  const backendStatus = useBackendStatus()
  const profileQuery = useProfile({ enabled: isAuthenticated })
  const profileSummary = createProfileSummary(profileQuery.data, user)
  const profileStateLabel = profileQuery.isLoading
    ? "Profile loading"
    : profileQuery.isError
      ? "Profile unavailable"
      : profileSummary.profileStateLabel

  const botStatusQuery = useDashboardBotStatus()
  const runningCount = botStatusQuery.data?.byStatus?.running ?? botStatusQuery.data?.byStatus?.RUNNING ?? 0
  const triggeredCount = botStatusQuery.data?.byStatus?.triggered ?? botStatusQuery.data?.byStatus?.TRIGGERED ?? 0
  const stoppedCount = botStatusQuery.data?.byStatus?.stopped ?? botStatusQuery.data?.byStatus?.STOPPED ?? 0
  const hasBotsData = !botStatusQuery.isLoading && !botStatusQuery.isError && botStatusQuery.data

  const [localTime, setLocalTime] = useState("")

  useEffect(() => {
    const updateTime = () => {
      const now = new Date()
      const days = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"]
      const months = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"]
      
      const dayName = days[now.getDay()]
      const monthName = months[now.getMonth()]
      const date = String(now.getDate()).padStart(2, "0")
      const year = now.getFullYear()
      
      let hours = now.getHours()
      const minutes = String(now.getMinutes()).padStart(2, "0")
      const seconds = String(now.getSeconds()).padStart(2, "0")
      const ampm = hours >= 12 ? "PM" : "AM"
      hours = hours % 12
      hours = hours ? hours : 12
      const hoursStr = String(hours).padStart(2, "0")
      
      const offset = -now.getTimezoneOffset()
      const hoursOffset = Math.floor(Math.abs(offset) / 60)
      const minsOffset = Math.abs(offset) % 60
      const timezoneString = `GMT${offset >= 0 ? "+" : "-"}${hoursOffset}${minsOffset > 0 ? `:${String(minsOffset).padStart(2, "0")}` : ""}`
      
      setLocalTime(`${dayName}, ${monthName} ${date}, ${year}, ${hoursStr}:${minutes}:${seconds} ${ampm} ${timezoneString}`)
    }
    updateTime()
    const timer = setInterval(updateTime, 1000)
    return () => clearInterval(timer)
  }, [])

  return (
    <header
      data-testid="topbar"
      className="glass-surface-subtle flex h-16 shrink-0 items-center justify-between border-b border-glass-border bg-card/70 backdrop-blur"
    >
      {/* Left Logo Container */}
      <div className="flex h-full w-52 shrink-0 items-center gap-2 px-4 md:px-6">
        <span className="flex h-9 w-9 items-center justify-center rounded-lg overflow-hidden bg-primary/10 text-primary shadow-sm border border-primary/20">
          <img src={logoImg} alt="TradingClaw Logo" className="h-full w-full object-cover" />
        </span>
        <span className="text-base font-semibold tracking-tight text-foreground">TradingClaw</span>
      </div>

      {/* Center Clock */}
      <div className="hidden flex-1 items-center justify-center md:flex">
        <div 
          className="flex items-center gap-2 px-3.5 py-1.5 rounded-lg border border-cyan-500/20 bg-cyan-950/20 shadow-sm shadow-cyan-950/30 backdrop-blur-sm transition-all duration-300 hover:border-cyan-500/40 hover:bg-cyan-950/30 group"
          role="timer"
          aria-live="polite"
        >
          <Clock className="size-3.5 text-cyan-400 dark:text-cyan-400 animate-pulse shrink-0" aria-hidden="true" />
          <span className="font-mono text-xs font-semibold tracking-wider text-cyan-200 dark:text-cyan-200">
            {localTime}
          </span>
        </div>
      </div>

      {/* Right Controls Container */}
      <div className="flex h-full items-center gap-2 sm:gap-3 px-4 md:px-6">
        {isAuthenticated && hasBotsData && (
          <Link
            to="/bots"
            className="hidden sm:inline-flex items-center gap-2 rounded-full border border-border/80 bg-background/60 px-3 py-1 text-xs text-muted-foreground shadow-sm transition-all hover:bg-muted/70 hover:border-primary/30 group"
            title="Bots status summary"
          >
            <Bot className="size-3.5 text-primary group-hover:animate-pulse" />
            <span className="font-semibold text-foreground">Bots:</span>
            <span className="flex items-center gap-1.5">
              <span className="size-1.5 rounded-full bg-emerald-500 animate-pulse" />
              <span className="font-mono text-emerald-600 dark:text-emerald-400 font-semibold">{runningCount}</span>
            </span>
            <span className="text-border">|</span>
            <span className="flex items-center gap-1.5">
              <span className="size-1.5 rounded-full bg-amber-500" />
              <span className="font-mono text-amber-600 dark:text-amber-400 font-semibold">{triggeredCount}</span>
            </span>
            <span className="text-border">|</span>
            <span className="flex items-center gap-1.5">
              <span className="size-1.5 rounded-full bg-slate-500 dark:bg-slate-400" />
              <span className="font-mono text-slate-600 dark:text-slate-300 font-semibold">{stoppedCount}</span>
            </span>
          </Link>
        )}
        <span
          aria-label={`${backendStatus.label}. ${backendStatus.description}`}
          aria-live="polite"
          className="inline-flex max-w-[12rem] items-center gap-2 rounded-full border border-border/80 bg-background/60 px-2.5 py-1 text-xs text-muted-foreground shadow-sm sm:max-w-none"
          role="status"
          title={backendStatus.description}
        >
          <span
            aria-hidden="true"
            className={cn(
              "size-2 rounded-full shadow-[0_0_0_3px_var(--tw-shadow-color)]",
              backendStatusTone[backendStatus.status],
            )}
          />
          <span className={cn("font-medium", backendStatusText[backendStatus.status])}>
            {backendStatus.label}
          </span>
        </span>
        <DropdownMenu>
          <DropdownMenuTrigger
            className="interactive-lift rounded-full outline-none focus-visible:focus-premium"
            aria-label="Open profile menu"
          >
            <Avatar className="ring-1 ring-primary/20" size="lg">
              {profileSummary.avatarUrl ? (
                <AvatarImage alt="" src={profileSummary.avatarUrl} />
              ) : null}
              <AvatarFallback className="bg-primary/15 text-xs font-semibold text-primary">
                {profileSummary.initials}
              </AvatarFallback>
            </Avatar>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            align="end"
            className="w-80 max-w-[calc(100vw-2rem)] p-2"
            sideOffset={10}
          >
            <div className="rounded-md bg-muted/45 p-3">
              <div className="flex items-center gap-3">
                <Avatar className="ring-1 ring-primary/20" size="lg">
                  {profileSummary.avatarUrl ? (
                    <AvatarImage alt="" src={profileSummary.avatarUrl} />
                  ) : null}
                  <AvatarFallback className="bg-primary/15 text-xs font-semibold text-primary">
                    {profileSummary.initials}
                  </AvatarFallback>
                </Avatar>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-foreground">
                    {profileSummary.displayName}
                  </p>
                  <p className="truncate text-xs text-muted-foreground">{profileSummary.email}</p>
                </div>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                <span className="rounded-md border border-border/70 bg-background/70 px-2 py-1 text-muted-foreground">
                  <Shield className="mr-1 inline size-3.5" aria-hidden="true" />
                  {profileSummary.riskLabel}
                </span>
                <span className="rounded-md border border-border/70 bg-background/70 px-2 py-1 text-muted-foreground">
                  {profileStateLabel}
                </span>
              </div>
            </div>

            <div className="mt-2 space-y-1">
              <Link
                className="flex items-center gap-2 rounded-md px-2 py-2 text-sm text-foreground outline-none transition-colors hover:bg-muted focus-visible:focus-premium"
                to="/settings?tab=profile"
              >
                <Settings className="size-4 text-muted-foreground" aria-hidden="true" />
                Settings
              </Link>
              <Link
                className="flex items-center gap-2 rounded-md px-2 py-2 text-sm text-foreground outline-none transition-colors hover:bg-muted focus-visible:focus-premium"
                to="/docs"
              >
                <FileText className="size-4 text-muted-foreground" aria-hidden="true" />
                Docs and support
              </Link>
              <button
                aria-describedby="avatar-upload-gap"
                className="flex w-full items-start gap-2 rounded-md px-2 py-2 text-left text-sm text-muted-foreground outline-none disabled:cursor-not-allowed disabled:opacity-70"
                disabled={!AVATAR_UPLOAD_CONTRACT.supported}
                type="button"
              >
                <Upload className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                <span>
                  <span className="block text-foreground">Avatar upload unavailable</span>
                  <span className="block text-xs" id="avatar-upload-gap">
                    {AVATAR_UPLOAD_CONTRACT.description}
                  </span>
                </span>
              </button>

              <div className="flex items-center justify-between rounded-md px-2 py-1.5 text-sm text-foreground">
                <span className="flex items-center gap-2">
                  <Sun className="size-4 text-muted-foreground" aria-hidden="true" />
                  <span>Theme</span>
                </span>
                <ThemeToggle />
              </div>
            </div>

            <DropdownMenuSeparator />
            <LogoutControl className="rounded-md px-2 py-2" />
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  )
}
