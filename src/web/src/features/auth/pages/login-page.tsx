import { zodResolver } from "@hookform/resolvers/zod"
import { LockKeyhole } from "lucide-react"
import { useForm } from "react-hook-form"
import { Link, useLocation, useNavigate } from "react-router-dom"

import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { notifyError, notifySuccess } from "@/components/shared/toast-events"
import { useAuth } from "@/hooks/use-auth"
import { loginSchema, type LoginFormValues } from "../schemas"
import { AuthFormField } from "../components/auth-form-field"
import { AuthLayout } from "../components/auth-layout"
import { SocialLoginPlaceholders } from "../components/social-login-placeholders"

type RedirectState = {
  from?: { pathname?: string }
  authMessage?: string
}

export default function LoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const redirectState = location.state as RedirectState | null
  const redirectPath = redirectState?.from?.pathname ?? "/"
  const {
    formState: { errors, isSubmitting },
    handleSubmit,
    register,
    setError,
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "",
      password: "",
      rememberMe: false,
    },
  })

  async function onSubmit(values: LoginFormValues) {
    const result = await login(values)
    if (result.error) {
      setError("root", { message: result.error.message })
      notifyError("Sign in failed", result.error.message)
      return
    }
    notifySuccess("Signed in", "Session restored.")
    navigate(redirectPath, { replace: true })
  }

  return (
    <AuthLayout title="Sign in" subtitle="Access your TradingClaw workspace.">
      <form className="grid gap-4" onSubmit={handleSubmit(onSubmit)} noValidate>
        {redirectState?.authMessage ? (
          <p className="rounded-lg border border-amber-300/30 bg-amber-500/10 px-3 py-2 text-sm text-amber-100">
            {redirectState.authMessage}
          </p>
        ) : null}

        <AuthFormField
          label="Email"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          error={errors.email?.message}
          {...register("email")}
        />
        <AuthFormField
          label="Password"
          type="password"
          autoComplete="current-password"
          placeholder="Enter your password"
          error={errors.password?.message}
          {...register("password")}
        />

        <div className="flex items-center justify-between gap-3 text-sm">
          <Checkbox
            className="border-white/25 bg-white/[0.05] checked:bg-emerald-300"
            label="Remember me"
            {...register("rememberMe")}
          />
          <Link className="text-emerald-300 hover:text-emerald-200" to="/forgot-password">
            Forgot password?
          </Link>
        </div>

        {errors.root?.message ? (
          <p className="rounded-lg border border-rose-300/30 bg-rose-500/10 px-3 py-2 text-sm text-rose-200">
            {errors.root.message}
          </p>
        ) : null}

        <Button
          className="h-10 bg-emerald-300 text-slate-950 hover:bg-emerald-200"
          disabled={isSubmitting}
          type="submit"
        >
          <LockKeyhole className="size-4" aria-hidden="true" />
          {isSubmitting ? "Signing in" : "Sign in"}
        </Button>

        <div className="flex items-center gap-3 text-xs text-slate-500">
          <span className="h-px flex-1 bg-white/10" />
          or
          <span className="h-px flex-1 bg-white/10" />
        </div>

        <SocialLoginPlaceholders />

        <p className="text-center text-sm text-slate-300">
          Need an account?{" "}
          <Link className="text-emerald-300 hover:text-emerald-200" to="/register">
            Create one
          </Link>
        </p>
      </form>
    </AuthLayout>
  )
}
