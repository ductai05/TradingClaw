/* eslint-disable react-refresh/only-export-components */
import { lazy } from "react"
import { Navigate, type RouteObject } from "react-router-dom"

import { ProtectedRoute } from "@/components/shared/protected-route"
import { PublicAuthRoute } from "@/features/auth/components/public-auth-route"
import RootLayout from "@/layouts/root-layout"

const LoginPage = lazy(() => import("@/features/auth/pages/login-page"))
const RegisterPage = lazy(() => import("@/features/auth/pages/register-page"))
const ForgotPasswordPage = lazy(() => import("@/features/auth/pages/forgot-password-page"))
const ResetPasswordPage = lazy(() => import("@/features/auth/pages/reset-password-page"))
const DocsPage = lazy(() => import("@/features/docs"))
const Dashboard = lazy(() => import("@/features/dashboard"))
const Market = lazy(() => import("@/features/market"))
const Bots = lazy(() => import("@/features/bots"))
const Alerts = lazy(() => import("@/features/alerts"))
const Journal = lazy(() => import("@/features/journal"))
const Reports = lazy(() => import("@/features/reports"))
const Backtest = lazy(() => import("@/features/backtest"))
const Settings = lazy(() => import("@/features/settings"))
const OnboardingPage = lazy(() => import("@/features/onboarding"))

export const appRoutes: RouteObject[] = [
  { path: "/docs", element: <DocsPage /> },
  {
    element: <PublicAuthRoute />,
    children: [
      { path: "/login", element: <LoginPage /> },
      { path: "/register", element: <RegisterPage /> },
      { path: "/forgot-password", element: <ForgotPasswordPage /> },
      { path: "/reset-password", element: <ResetPasswordPage /> },
    ],
  },
  {
    element: <ProtectedRoute />,
    children: [
      { path: "/onboarding", element: <OnboardingPage /> },
      {
        path: "/",
        element: <RootLayout />,
        children: [
          { index: true, element: <Dashboard /> },
          { path: "market", element: <Market /> },
          { path: "market/:symbol", element: <Market /> },
          { path: "bots", element: <Bots /> },
          { path: "alerts", element: <Alerts /> },
          { path: "journal", element: <Journal /> },
          { path: "reports", element: <Reports /> },
          { path: "backtest", element: <Backtest /> },
          { path: "settings", element: <Settings /> },
          { path: "profile", element: <Navigate to="/settings?tab=profile" replace /> },
        ],
      },
    ],
  },
]
