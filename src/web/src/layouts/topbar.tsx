import { FileText, Settings, Shield, Upload } from "lucide-react"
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
import type { BackendConnectionStatus } from "@/lib/backend-health"
import { cn } from "@/lib/utils"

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

  return (
    <header
      data-testid="topbar"
      className="glass-surface-subtle flex shrink-0 items-center justify-between gap-3 border-b border-glass-border bg-card/70 px-4 py-3 backdrop-blur md:px-6"
    >
      <div className="min-w-0">
        <p className="text-sm font-semibold text-foreground">TradingClaw</p>
        <p className="hidden text-xs text-muted-foreground sm:block">Secure trading cockpit</p>
      </div>

      <div className="flex min-w-0 items-center gap-2 sm:gap-3">
        <ThemeToggle />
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
          <span className="hidden max-w-48 truncate text-muted-foreground lg:inline">
            {backendStatus.description}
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
            </div>

            <DropdownMenuSeparator />
            <LogoutControl className="rounded-md px-2 py-2" />
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  )
}
