import { QueryClientProvider } from '@tanstack/react-query'
import { Suspense } from 'react'
import { createBrowserRouter, RouterProvider } from 'react-router-dom'
import { queryClient } from '@/lib/query-client'
import { LoadingSpinner } from '@/components/shared/loading-spinner'
import { AuthProvider } from '@/providers/auth-provider'
import { appRoutes } from '@/app-routes'
import { ThemeProvider } from '@/providers/theme-provider'
import { ToastProvider } from '@/components/shared/toast-events'
import { ErrorBoundary } from '@/components/shared/error-boundary'

const router = createBrowserRouter(appRoutes, {
  future: {
    v7_relativeSplatPath: true,
    v7_startTransition: true,
  },
})

export default function App() {
  return (
    <AuthProvider>
      <ThemeProvider>
        <QueryClientProvider client={queryClient}>
          <ToastProvider />
          <ErrorBoundary>
            <Suspense fallback={<LoadingSpinner fullPage />}>
              <RouterProvider router={router} future={{ v7_startTransition: true }} />
            </Suspense>
          </ErrorBoundary>
        </QueryClientProvider>
      </ThemeProvider>
    </AuthProvider>
  )
}

