import { Bell, Bot, CandlestickChart } from "lucide-react"
import { Link } from "react-router-dom"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import type { DashboardQuickAction } from "../types"

interface DashboardQuickActionsProps {
  actions: DashboardQuickAction[]
}

const icons = {
  "/bots": Bot,
  "/market": CandlestickChart,
  "/alerts": Bell,
}

export function DashboardQuickActions({ actions }: DashboardQuickActionsProps) {
  return (
    <Card className="min-h-full">
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium">Quick Actions</CardTitle>
      </CardHeader>
      <CardContent className="grid gap-2">
        {actions.map((action) => {
          const Icon = icons[action.to as keyof typeof icons] ?? Bot
          return (
            <Link
              key={action.to}
              className="interactive-lift flex items-center gap-3 rounded-lg border border-glass-border bg-background/35 px-3 py-2 text-sm outline-none transition hover:bg-muted/70 focus-visible:focus-premium"
              to={action.to}
            >
              <Icon className="h-4 w-4 text-primary" aria-hidden="true" />
              <span>
                <span className="block font-medium text-foreground">{action.label}</span>
                <span className="block text-xs text-muted-foreground">{action.description}</span>
              </span>
            </Link>
          )
        })}
      </CardContent>
    </Card>
  )
}
