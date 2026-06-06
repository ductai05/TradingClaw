import { Outlet } from 'react-router-dom'
import { AppBreadcrumbs } from '@/components/shared/app-breadcrumbs'
import { BottomNav } from '@/components/shared/bottom-nav'
import { CommandPalette } from '@/components/shared/command-palette'
import { Sidebar } from './sidebar'
import { Topbar } from './topbar'

export default function RootLayout() {
  return (
    <div
      data-testid="app-shell"
      className="flex h-dvh min-h-dvh flex-col overflow-hidden bg-[hsl(var(--premium-bg-hsl))] text-foreground"
    >
      <Topbar />
      <div data-testid="app-content" className="flex min-w-0 flex-1 overflow-hidden">
        <Sidebar />
        <main
          data-testid="app-main"
          className="flex-1 overflow-y-auto overflow-x-hidden px-4 py-4 pb-24 md:p-6 md:pb-8"
        >
          <div className="mb-4">
            <AppBreadcrumbs />
          </div>
          <Outlet />
        </main>
      </div>
      <CommandPalette />
      <BottomNav />
    </div>
  )
}
