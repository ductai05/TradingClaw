import { zodResolver } from "@hookform/resolvers/zod"
import { KeyRound } from "lucide-react"
import { useForm, useWatch } from "react-hook-form"
import { Link, useNavigate } from "react-router-dom"

import { Button } from "@/components/ui/button"
import { notifyError, notifySuccess } from "@/components/shared/toast-events"
import { useAuth } from "@/hooks/use-auth"
import { AuthFormField } from "../components/auth-form-field"
import { AuthLayout } from "../components/auth-layout"
import { PasswordStrengthMeter } from "../components/password-strength-meter"
import { resetPasswordSchema, type ResetPasswordFormValues } from "../schemas"

export default function ResetPasswordPage() {
  const { resetPassword } = useAuth()
  const navigate = useNavigate()
  const {
    control,
    formState: { errors, isSubmitting },
    handleSubmit,
    register,
    setError,
  } = useForm<ResetPasswordFormValues>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: {
      confirmPassword: "",
      password: "",
    },
  })
  const password = useWatch({ control, name: "password" }) ?? ""

  async function onSubmit(values: ResetPasswordFormValues) {
    const result = await resetPassword(values)
    if (result.error) {
      setError("root", { message: result.error.message })
      notifyError("Password update failed", result.error.message)
      return
    }
    notifySuccess("Password updated", "Sign in with your new password.")
    navigate("/login", { replace: true })
  }

  return (
    <AuthLayout title="Update password" subtitle="Create a new password for this account.">
      <form className="grid gap-4" onSubmit={handleSubmit(onSubmit)} noValidate>
        <AuthFormField
          label="New password"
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

        {errors.root?.message ? (
          <div className="grid gap-2 rounded-lg border border-rose-300/30 bg-rose-500/10 px-3 py-2 text-sm text-rose-200">
            <p>{errors.root.message}</p>
            <Link className="w-fit text-rose-100 underline-offset-4 hover:underline" to="/forgot-password">
              Request another reset link
            </Link>
          </div>
        ) : null}

        <Button
          className="h-10 bg-emerald-300 text-slate-950 hover:bg-emerald-200"
          disabled={isSubmitting}
          type="submit"
        >
          <KeyRound className="size-4" aria-hidden="true" />
          {isSubmitting ? "Updating" : "Update password"}
        </Button>

        <p className="text-center text-sm text-slate-300">
          Already updated?{" "}
          <Link className="text-emerald-300 hover:text-emerald-200" to="/login">
            Sign in
          </Link>
        </p>
      </form>
    </AuthLayout>
  )
}
