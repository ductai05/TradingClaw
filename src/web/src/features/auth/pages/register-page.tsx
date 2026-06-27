import { zodResolver } from "@hookform/resolvers/zod"
import { UserPlus } from "lucide-react"
import { useId } from "react"
import { useForm, useWatch } from "react-hook-form"
import { Link, useNavigate } from "react-router-dom"

import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { notifyError, notifySuccess } from "@/components/shared/toast-events"
import { useAuth } from "@/hooks/use-auth"
import { AuthFormField } from "../components/auth-form-field"
import { AuthLayout } from "../components/auth-layout"
import { PasswordStrengthMeter } from "../components/password-strength-meter"
import { SocialLoginPlaceholders } from "../components/social-login-placeholders"
import { registerSchema, type RegisterFormValues } from "../schemas"

export default function RegisterPage() {
  const { register: registerAccount } = useAuth()
  const navigate = useNavigate()
  const termsInputId = useId()
  const termsLabelId = useId()
  const {
    control,
    formState: { errors, isSubmitting },
    handleSubmit,
    register,
    setError,
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      acceptedTerms: false,
      confirmPassword: "",
      email: "",
      fullName: "",
      password: "",
    },
  })
  const password = useWatch({ control, name: "password" }) ?? ""

  async function onSubmit(values: RegisterFormValues) {
    const result = await registerAccount(values)
    if (result.error) {
      setError("root", { message: result.error.message })
      notifyError("Account creation failed", result.error.message)
      return
    }
    notifySuccess("Account created", "Check your email if confirmation is required.")
    navigate("/login", { replace: true })
  }

  return (
    <AuthLayout title="Create account" subtitle="Set up a TradingClaw profile.">
      <form className="grid gap-4" onSubmit={handleSubmit(onSubmit)} noValidate>
        <AuthFormField
          label="Full name"
          autoComplete="name"
          placeholder="Alex Morgan"
          error={errors.fullName?.message}
          {...register("fullName")}
        />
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
          autoComplete="new-password"
          placeholder="Create a password"
          error={errors.password?.message}
          {...register("password")}
        />
        <PasswordStrengthMeter password={password} />
        <AuthFormField
          label="Confirm password"
          type="password"
          autoComplete="new-password"
          placeholder="Repeat your password"
          error={errors.confirmPassword?.message}
          {...register("confirmPassword")}
        />

        <div className="grid gap-2">
          <div className="flex items-center gap-2">
            <Checkbox
              id={termsInputId}
              aria-labelledby={termsLabelId}
              className="border-white/25 bg-white/[0.05] checked:bg-emerald-300"
              {...register("acceptedTerms")}
            />
            <span id={termsLabelId} className="text-sm font-medium leading-none text-slate-300">
              I accept the{" "}
              <Link
                className="text-emerald-300 underline-offset-4 hover:text-emerald-200 hover:underline focus-visible:focus-premium"
                to="/docs#policy"
              >
                terms
              </Link>
            </span>
          </div>
          {errors.acceptedTerms?.message ? (
            <p className="text-xs text-rose-300">{errors.acceptedTerms.message}</p>
          ) : null}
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
          <UserPlus className="size-4" aria-hidden="true" />
          {isSubmitting ? "Creating" : "Create account"}
        </Button>

        <div className="flex items-center gap-3 text-xs text-slate-500">
          <span className="h-px flex-1 bg-white/10" />
          or
          <span className="h-px flex-1 bg-white/10" />
        </div>

        <SocialLoginPlaceholders />

        <p className="text-center text-sm text-slate-300">
          Already registered?{" "}
          <Link className="text-emerald-300 hover:text-emerald-200" to="/login">
            Sign in
          </Link>
        </p>
      </form>
    </AuthLayout>
  )
}
