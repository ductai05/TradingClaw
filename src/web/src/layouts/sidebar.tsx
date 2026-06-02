import { NavLink } from 'react-router-dom'
import {
  LayoutDashboard,
  CandlestickChart,
  Bot,
  Bell,
  BookOpen,
  BarChart3,
  Settings,
  User,
  Zap,
} from 'lucide-react'
import { LogoutControl } from '@/components/shared/logout-control'
import { cn } from '@/lib/utils'

const navItems = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/market', label: 'Market', icon: CandlestickChart },
  { to: '/bots', label: 'Bots', icon: Bot },
  { to: '/alerts', label: 'Alerts', icon: Bell },
  { to: '/journal', label: 'Journal', icon: BookOpen },
  { to: '/reports', label: 'Reports', icon: BarChart3 },
  { to: '/settings', label: 'Settings', icon: Settings },
  { to: '/profile', label: 'Profile', icon: User },
]

export function Sidebar() {
  return (
    <aside className="hidden flex-col w-56 min-h-screen border-r border-border bg-card shrink-0 md:flex">
      {/* Logo */}
      <div className="flex items-center gap-2 px-4 py-5 border-b border-border">
        <Zap className="h-6 w-6 text-primary" />
        <span className="font-semibold text-base tracking-tight">TradingClaw</span>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-2 py-4 space-y-1">
        {navItems.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-3 px-3 py-2 rounded-md text-sm transition-colors',
                isActive
                  ? 'bg-primary/10 text-primary font-medium'
                  : 'text-muted-foreground hover:bg-muted hover:text-foreground',
              )
            }
          >
            <Icon className="h-4 w-4 shrink-0" />
            {label}
          </NavLink>
        ))}
      </nav>

      {/* Footer */}
      <div className="space-y-3 px-4 py-3 border-t border-border">
        <LogoutControl className="-mx-2" />
        <p className="text-xs text-muted-foreground">CSC10011 · AI23@HCMUS</p>
      </div>
    </aside>
  )
}
