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
import logoImg from '@/assets/logo.png'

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
    <aside
      data-testid="desktop-sidebar"
      className="glass-surface-subtle hidden min-h-dvh w-60 shrink-0 flex-col border-r border-glass-border bg-card/70 md:flex"
    >
      {/* Logo */}
      <div className="flex items-center gap-2 border-b border-glass-border px-4 py-5">
        <span className="flex h-9 w-9 items-center justify-center rounded-lg overflow-hidden bg-primary/10 text-primary shadow-sm border border-primary/20">
          <img src={logoImg} alt="TradingClaw Logo" className="h-full w-full object-cover" />
        </span>
        <span className="text-base font-semibold tracking-tight">TradingClaw</span>
      </div>

      {/* Nav */}
      <nav className="flex-1 space-y-1 px-2 py-4">
        {navItems.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              cn(
                'interactive-lift flex items-center gap-3 rounded-md px-3 py-2 text-sm outline-none transition-colors focus-visible:focus-premium',
                isActive
                  ? 'border border-primary/20 bg-primary/10 font-medium text-primary shadow-sm'
                  : 'text-muted-foreground hover:bg-muted/70 hover:text-foreground',
              )
            }
          >
            <Icon className="h-4 w-4 shrink-0" />
            {label}
          </NavLink>
        ))}
      </nav>

      {/* Footer */}
      <div className="space-y-3 border-t border-glass-border px-4 py-3">
        <LogoutControl className="-mx-2" />
        <p className="text-xs text-muted-foreground">CSC10011 · AI23@HCMUS</p>
      </div>
    </aside>
  )
}
