import { QueryClientProvider } from '@tanstack/react-query'
import { lazy, Suspense } from 'react'
import { createBrowserRouter, RouterProvider } from 'react-router-dom'
import { queryClient } from '@/lib/query-client'
import RootLayout from '@/layouts/root-layout'
import { LoadingSpinner } from '@/components/shared/loading-spinner'

const Dashboard = lazy(() => import('@/features/dashboard'))
const Market = lazy(() => import('@/features/market'))
const Bots = lazy(() => import('@/features/bots'))
const Alerts = lazy(() => import('@/features/alerts'))
const Journal = lazy(() => import('@/features/journal'))
const Reports = lazy(() => import('@/features/reports'))

const router = createBrowserRouter([
  {
    path: '/',
    element: <RootLayout />,
    children: [
      { index: true, element: <Dashboard /> },
      { path: 'market/:symbol', element: <Market /> },
      { path: 'bots', element: <Bots /> },
      { path: 'alerts', element: <Alerts /> },
      { path: 'journal', element: <Journal /> },
      { path: 'reports', element: <Reports /> },
    ],
  },
])

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <Suspense fallback={<LoadingSpinner fullPage />}>
        <RouterProvider router={router} />
      </Suspense>
    </QueryClientProvider>
  )
}
