import { AlertTriangle, CheckCircle2, Circle, CircleAlert, CircleStop, Info, Play } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"

export type StatusBadgeStatus =
  | "active"
  | "triggered"
  | "stopped"
  | "critical"
  | "warning"
  | "info"
  | "success"
  | "neutral"

interface StatusBadgeProps {
  className?: string
  label?: string
  status: StatusBadgeStatus | string
}

const statusConfig: Record<
  StatusBadgeStatus,
  { className: string; icon: typeof Circle; label: string }
> = {
  active: {
    className: "border-emerald-500/30 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
    icon: Play,
    label: "Active",
  },
  triggered: {
    className: "border-amber-500/30 bg-amber-500/15 text-amber-700 dark:text-amber-300",
    icon: AlertTriangle,
    label: "Triggered",
  },
  stopped: {
    className: "border-border bg-muted text-muted-foreground",
    icon: CircleStop,
    label: "Stopped",
  },
  critical: {
    className: "border-rose-500/35 bg-rose-500/15 text-rose-700 dark:text-rose-300",
    icon: CircleAlert,
    label: "Critical",
  },
  warning: {
    className: "border-amber-500/35 bg-amber-500/15 text-amber-700 dark:text-amber-300",
    icon: AlertTriangle,
    label: "Warning",
  },
  info: {
    className: "border-sky-500/35 bg-sky-500/15 text-sky-700 dark:text-sky-300",
    icon: Info,
    label: "Info",
  },
  success: {
    className: "border-emerald-500/35 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
    icon: CheckCircle2,
    label: "Success",
  },
  neutral: {
    className: "border-border bg-muted text-muted-foreground",
    icon: Circle,
    label: "Neutral",
  },
}

function normalizeStatus(status: string): StatusBadgeStatus {
  if (status in statusConfig) return status as StatusBadgeStatus
  return "neutral"
}

export function StatusBadge({ className, label, status }: StatusBadgeProps) {
  const normalized = normalizeStatus(status)
  const config = statusConfig[normalized]
  const Icon = config.icon
  const displayLabel = label ?? config.label

  return (
    <Badge
      aria-label={displayLabel}
      className={cn("border capitalize", config.className, className)}
      data-status={status}
      variant="outline"
    >
      <Icon className="h-3 w-3" aria-hidden="true" />
      {displayLabel}
    </Badge>
  )
}
