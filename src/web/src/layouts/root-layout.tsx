import { Outlet } from 'react-router-dom'
import { BottomNav } from '@/components/shared/bottom-nav'
import { CommandPalette } from '@/components/shared/command-palette'
import { Sidebar } from './sidebar'
import { Topbar } from './topbar'
import { MarketMarquee } from '@/features/dashboard/components/market-marquee'

export default function RootLayout() {
  return (
    <div
      data-testid="app-shell"
      className="flex h-dvh min-h-dvh flex-col overflow-hidden bg-[hsl(var(--premium-bg-hsl))] text-foreground"
    >
      <MarketMarquee />
      <Topbar />
      <div data-testid="app-content" className="flex min-w-0 flex-1 overflow-hidden">
        <Sidebar />
        <main
          data-testid="app-main"
          className="flex-1 overflow-y-auto overflow-x-hidden px-4 py-4 pb-24 md:p-6 md:pb-8"
        >
          <Outlet />
        </main>
      </div>
      <CommandPalette />
      <BottomNav />
    </div>
  )
}
