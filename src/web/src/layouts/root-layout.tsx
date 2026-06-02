import { Outlet } from 'react-router-dom'
import { AppBreadcrumbs } from '@/components/shared/app-breadcrumbs'
import { BottomNav } from '@/components/shared/bottom-nav'
import { CommandPalette } from '@/components/shared/command-palette'
import { Sidebar } from './sidebar'
import { Topbar } from './topbar'

export default function RootLayout() {
  return (
    <div className="flex h-screen overflow-hidden bg-background">
      <Sidebar />
      <div className="flex flex-col flex-1 min-w-0">
        <Topbar />
        <main className="flex-1 overflow-y-auto p-4 pb-20 md:p-6">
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
