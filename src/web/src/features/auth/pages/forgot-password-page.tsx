import { zodResolver } from "@hookform/resolvers/zod"
import { Send } from "lucide-react"
import { useState } from "react"
import { useForm } from "react-hook-form"
import { Link } from "react-router-dom"

import { Button } from "@/components/ui/button"
import { notifyError, notifySuccess } from "@/components/shared/toast-events"
import { useAuth } from "@/hooks/use-auth"
import { AuthFormField } from "../components/auth-form-field"
import { AuthLayout } from "../components/auth-layout"
import { forgotPasswordSchema, type ForgotPasswordFormValues } from "../schemas"

export default function ForgotPasswordPage() {
  const { forgotPassword } = useAuth()
  const [submittedEmail, setSubmittedEmail] = useState<string | null>(null)
  const {
    formState: { errors, isSubmitting },
    handleSubmit,
    register,
    setError,
  } = useForm<ForgotPasswordFormValues>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: "" },
  })

  async function onSubmit(values: ForgotPasswordFormValues) {
    const result = await forgotPassword(values)
    if (result.error) {
      setError("root", { message: result.error.message })
      notifyError("Reset request failed", result.error.message)
      return
    }
    setSubmittedEmail(values.email)
    notifySuccess("Reset email sent", "Check your inbox.")
  }

  return (
    <AuthLayout title="Reset password" subtitle="Request a password reset link.">
      {submittedEmail ? (
        <div className="grid gap-4">
          <p className="rounded-lg border border-emerald-300/30 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-100">
            Reset instructions sent to {submittedEmail}.
          </p>
          <Link
            className="inline-flex h-10 items-center justify-center rounded-lg bg-emerald-300 px-3 text-sm font-medium text-slate-950 hover:bg-emerald-200"
            to="/login"
          >
            Return to sign in
          </Link>
        </div>
      ) : (
        <form className="grid gap-4" onSubmit={handleSubmit(onSubmit)} noValidate>
          <AuthFormField
            label="Email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            error={errors.email?.message}
            {...register("email")}
          />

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
            <Send className="size-4" aria-hidden="true" />
            {isSubmitting ? "Sending" : "Send reset link"}
          </Button>

          <p className="text-center text-sm text-slate-300">
            Remembered it?{" "}
            <Link className="text-emerald-300 hover:text-emerald-200" to="/login">
              Sign in
            </Link>
          </p>
        </form>
      )}
    </AuthLayout>
  )
}
