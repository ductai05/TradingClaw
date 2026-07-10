import { Bell, CandlestickChart, LayoutDashboard, Settings } from "lucide-react"
import { NavLink } from "react-router-dom"

import { cn } from "@/lib/utils"
import { LogoutControl } from "./logout-control"

const items = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/market", label: "Market", icon: CandlestickChart },
  // { to: "/bots", label: "Bots", icon: Bot }, // Temporarily hidden: integrated into Market panel
  { to: "/alerts", label: "Alerts", icon: Bell },
  { to: "/settings", label: "Settings", icon: Settings },
]

export function BottomNav() {
  return (
    <nav
      data-testid="mobile-bottom-nav"
      className="glass-surface-strong fixed inset-x-0 bottom-0 z-30 grid border-t border-glass-border bg-card/85 pb-[env(safe-area-inset-bottom)] md:hidden"
      // +1 for the LogoutControl child; derive from items so columns never drift when a link is added/removed
      style={{ gridTemplateColumns: `repeat(${items.length + 1}, minmax(0, 1fr))` }}
    >
      {items.map(({ end, icon: Icon, label, to }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          className={({ isActive }) =>
            cn(
              "interactive-lift flex h-14 flex-col items-center justify-center gap-1 text-[11px] outline-none focus-visible:focus-premium",
              isActive ? "bg-primary/10 text-primary" : "text-muted-foreground",
            )
          }
        >
          <Icon className="h-4 w-4" aria-hidden="true" />
          {label}
        </NavLink>
      ))}
      <LogoutControl mobile label="Log out" />
    </nav>
  )
}
